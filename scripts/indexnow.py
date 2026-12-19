"""IndexNow: fingerprint public pages, submit changes only after Pages deploy."""
import argparse
import hashlib
import json
import re
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from xml.etree import ElementTree as ET

HOST = "www.shanjialab.com"
ORIGIN = "https://" + HOST
KEY = "6cf2591223d9103e9640c4c29b5cda8b"
KEY_URL = ORIGIN + "/" + KEY + ".txt"
ENDPOINT = "https://api.indexnow.org/indexnow"
UA = "ShanjiaLab-IndexNow/1.0"
REPO = Path(__file__).resolve().parents[1]

def canonical(url):
    p = urlsplit(url)
    if p.scheme != "https" or p.netloc != HOST or p.query or p.fragment or not p.path.endswith("/"):
        raise ValueError("Unexpected sitemap URL: " + url)
    if any(x in (".", "..") for x in unquote(p.path).split("/")):
        raise ValueError("Unsafe URL: " + url)
    return url

class Content(HTMLParser):
    """Ignore Next build IDs, scripts, styling and cosmetic markup."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = None

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip = tag
        if self.skip:
            return
        a = dict(attrs)
        if tag == "meta" and a.get("name") == "description":
            self.parts.append(("description", a.get("content", "")))
        if tag == "link" and "icon" in a.get("rel", "").lower().split():
            self.parts.append(("icon", a.get("href", ""), a.get("sizes", "")))
        if tag in ("a", "img", "iframe"):
            value = a.get("href" if tag == "a" else "src", "")
            if value and not value.startswith(("#", "/_next/")):
                self.parts.append((tag, value, a.get("alt", "")))

    def handle_endtag(self, tag):
        if self.skip == tag:
            self.skip = None

    def handle_data(self, data):
        if not self.skip and data.strip():
            self.parts.append(" ".join(data.split()))

def add_data(digest, paths):
    for path in sorted(set(paths)):
        if path.is_file() and path.suffix.lower() in (".json", ".csv", ".tsv", ".md", ".txt", ".pdf"):
            digest.update(path.relative_to(REPO).as_posix().encode())
            digest.update(b"\0")
            with path.open("rb") as f:
                for chunk in iter(lambda: f.read(1024 * 1024), b""):
                    digest.update(chunk)
            digest.update(b"\0")

def manifest(out):
    root = ET.parse(out / "sitemap.xml")
    urls = [canonical(e.text) for e in root.findall("{*}url/{*}loc")]
    if not urls or len(urls) != len(set(urls)):
        raise ValueError("Empty or duplicate sitemap URLs")
    if (out / (KEY + ".txt")).read_text().strip() != KEY:
        raise ValueError("Missing or invalid IndexNow key file")
    result = {}
    for url in urls:
        path = unquote(urlsplit(url).path)
        file = out / path.lstrip("/") / "index.html"
        parser = Content()
        parser.feed(file.read_text(encoding="utf-8"))
        digest = hashlib.sha256(json.dumps(parser.parts, ensure_ascii=False, separators=(",", ":")).encode())
        # Capture published datasets used by interactive pages even if the
        # initial rendered HTML is unchanged.
        if path == "/":
            # A refreshed icon at a stable URL should also prompt a homepage recrawl.
            for asset in ("favicon.ico", "favicon-96.png", "assets/shanjia-logo-search.png"):
                target = out / asset
                if target.is_file():
                    digest.update(asset.encode())
                    digest.update(b"\0")
                    digest.update(target.read_bytes())
        if path in ("/", "/evaluations/"):
            add_data(digest, list((REPO / "source/lib/generated").rglob("*")) +
                     list((out / "data/lab-results").rglob("*")))
        if path == "/papers/":
            add_data(digest, list((REPO / "source/data/paper-studies").rglob("*")) +
                     list((out / "papers").rglob("*")))
        result[url] = digest.hexdigest()
    return result

def read_state(path):
    if not path.is_file():
        return {}
    value = json.loads(path.read_text())
    if not isinstance(value, dict):
        raise ValueError("Invalid state format")
    for url, digest in value.items():
        canonical(url)
        if not isinstance(digest, str) or not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError("Invalid digest")
    return value

def changed_urls(old, new):
    return sorted(url for url in old.keys() | new.keys() if old.get(url) != new.get(url))

def write_state(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + "\n")
    tmp.replace(path)

def verify_key():
    # Pages/CDN may take a short time to serve the new key after deployment.
    for attempt in range(5):
        try:
            req = Request(KEY_URL, headers={"User-Agent": UA, "Cache-Control": "no-cache"})
            with urlopen(req, timeout=20) as response:
                if response.geturl() == KEY_URL and response.read(1024).decode().strip() == KEY:
                    return
            raise ValueError("Unexpected live key response")
        except (HTTPError, URLError, TimeoutError, ValueError) as exc:
            print(f"Live key check {attempt + 1}/5: {exc}", flush=True)
            if attempt < 4:
                time.sleep(10 * (attempt + 1))
    raise RuntimeError("Published IndexNow key not verified; no URLs sent")

def submit(new_file, state_file):
    new = read_state(new_file)
    if not new:
        raise ValueError("Missing or empty current manifest")
    old = read_state(state_file)
    urls = changed_urls(old, new)
    print(f"IndexNow: {len(urls)} changed/new/removed URLs; {len(new)} current URLs", flush=True)
    if not urls:
        return
    verify_key()
    for start in range(0, len(urls), 10000):
        batch = urls[start:start + 10000]
        body = json.dumps({"host": HOST, "key": KEY, "keyLocation": KEY_URL, "urlList": batch}).encode()
        req = Request(ENDPOINT, data=body, headers={"User-Agent": UA, "Content-Type": "application/json; charset=utf-8"}, method="POST")
        # No automatic retries on rejection/throttling; preserve prior state
        # so the next successful deployment can retry the outstanding URLs.
        with urlopen(req, timeout=30) as response:
            status = response.status
        if status not in (200, 202):
            raise RuntimeError(f"Unexpected IndexNow HTTP {status}")
        print(f"IndexNow HTTP {status}: accepted {len(batch)} URLs", flush=True)
        for url in batch:
            print(url, flush=True)
    write_state(state_file, new)

def self_test():
    a, b, c = (ORIGIN + "/" + x + "/" for x in ("a", "b", "c"))
    assert changed_urls({a: "1", b: "2"}, {a: "1", c: "3"}) == [b, c]
    assert changed_urls({a: "1"}, {a: "2"}) == [a]
    assert changed_urls({a: "1"}, {a: "1"}) == []
    p, q = Content(), Content()
    p.feed('<p class="one">Text</p><script>build123</script>')
    q.feed('<p class="two">Text</p><script>build456</script>')
    assert p.parts == q.parts
    p.feed('<link rel="icon" href="/favicon.ico">')
    assert p.parts != q.parts

    try:
        canonical("https://example.org/")
    except ValueError:
        pass
    else:
        raise AssertionError("Foreign host accepted")
    print("IndexNow self-tests passed")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    build = sub.add_parser("manifest")
    build.add_argument("out", type=Path)
    build.add_argument("manifest", type=Path)
    send = sub.add_parser("submit")
    send.add_argument("manifest", type=Path)
    send.add_argument("state", type=Path)
    sub.add_parser("self-test")
    args = parser.parse_args()
    if args.command == "manifest":
        value = manifest(args.out.resolve())
        write_state(args.manifest, value)
        print(f"Fingerprinted {len(value)} public sitemap URLs")
    elif args.command == "submit":
        submit(args.manifest, args.state)
    else:
        self_test()
