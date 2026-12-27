"""Compare canonical HTTPS responses with the checked Pages export."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html import escape
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import time
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.robotparser import RobotFileParser

from indexnow import Content, ORIGIN, REPO

BASE = ("/", "/blog/", "/en/blog/", "/robots.txt", "/sitemap.xml", "/feed.xml")
BLOCK = re.compile(r"\b(noindex|none)\b", re.I)


def paths():
    posts = json.loads((REPO / "source/data/blog/index.json").read_text())
    result = list(BASE)
    for post in posts:
        slug = post["slug"]
        if not re.fullmatch(r"[a-z0-9-]+", slug):
            raise ValueError("Invalid blog slug")
        result.extend([f"/blog/{slug}/", f"/en/blog/{slug}/"])
    return result


class Page(Content):
    def __init__(self):
        super().__init__()
        self.in_article = self.paragraph = False
        self.text_length = 0
        self.links = set()

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        a = dict(attrs)
        if tag == "article":
            self.in_article = True
        if tag == "p":
            self.paragraph = self.in_article
        if tag == "a":
            self.links.add(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot"):
            if BLOCK.search(a.get("content", "")):
                raise ValueError("Page excludes indexing")

    def handle_endtag(self, tag):
        super().handle_endtag(tag)
        if tag == "article":
            self.in_article = False
        if tag in ("p", "article"):
            self.paragraph = False

    def handle_data(self, data):
        if self.paragraph and not self.skip:
            self.text_length += len(data.strip())


def manifest(root):
    targets = paths()
    robots = RobotFileParser()
    robots.parse((root / "robots.txt").read_text().splitlines())
    checks = {}
    for path in targets:
        url = ORIGIN + path
        for bot in ("OAI-SearchBot", "Googlebot", "bingbot"):
            if path != "/robots.txt" and not robots.can_fetch(bot, url):
                raise ValueError(f"{bot} blocked at {path}")
        file = root / path.lstrip("/")
        if path.endswith("/"):
            file /= "index.html"
        body = file.read_bytes()
        if path.endswith("/"):
            page = Page()
            page.feed(body.decode())
            page.close()
            if path not in BASE and (page.text_length < 100 or url not in page.links):
                raise ValueError(f"Check static paragraphs and citation at {path}")
            if path in ("/blog/", "/en/blog/"):
                for child in targets:
                    if child.startswith(path) and child != path and child not in page.links:
                        raise ValueError(f"Missing archive link to {child}")
        checks[path] = sha256(body).hexdigest()
    return checks


class Direct(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(path, digest):
    request = Request(ORIGIN + path, headers={
        "User-Agent": "PangolinLab-PublishCheck/1.0",
        "Cache-Control": "no-cache", "Accept-Encoding": "identity",
    })
    try:
        with build_opener(Direct).open(request, timeout=10) as response:
            if response.status != 200:
                return f"HTTP {response.status}"
            if any(BLOCK.search(h) for h in response.headers.get_all("X-Robots-Tag", [])):
                return "X-Robots-Tag excludes indexing"
            if path.endswith("/") and response.headers.get_content_type() != "text/html":
                return "Unexpected HTML content type"
            if sha256(response.read(10_000_000)).hexdigest() != digest:
                return "HTTP 200, content differs from this build"
    except (OSError, HTTPException) as error:
        return str(error)[:160]
    return ""


def check_aliases():
    """Report entry point redirects without making them a gate on canonical URLs."""
    from urllib.error import HTTPError
    from urllib.parse import urljoin
    for start, target in (("https://shanjialab.com/", ORIGIN + "/"),
                          (ORIGIN + "/blog", ORIGIN + "/blog/")):
        url = start
        try:
            for step in range(3):
                req = Request(url, headers={"User-Agent": "PangolinLab-PublishCheck/1.0"})
                try:
                    with build_opener(Direct).open(req, timeout=8) as response:
                        print("Entry", start, response.status, url, "canonical" if url == target else "check redirect")
                        break
                except HTTPError as error:
                    with error:
                        if error.code not in (301, 302, 303, 307, 308):
                            raise
                        dest = urljoin(url, error.headers.get("Location", ""))
                        print("Redirect", url, error.code, dest)
                        if dest != target:
                            print("Unexpected destination, stopping", start)
                            break
                        url = dest
        except (OSError, HTTPException) as error:
            print("Entry check", start, str(error)[:140])


def verify(checks, delays=(0, 10, 30, 60)):
    if set(checks) != set(paths()):
        raise ValueError("Expected URL set changed")
    pending = list(checks)
    errors = {}
    for delay in delays:
        if delay:
            time.sleep(delay)
        with ThreadPoolExecutor(max_workers=4) as pool:
            results = pool.map(lambda p: fetch(p, checks[p]), pending)
            for path, error in zip(pending, results):
                errors[path] = error
                print(path, error or "200 OK, matches export", flush=True)
        pending = [path for path in pending if errors[path]]
        if not pending:
            break
    report = [f"### 官网发布验收 · {len(checks)-len(pending)}/{len(checks)} 通过",
              "", "核对 HTTPS 响应和本次构建的文件内容。搜索收录及 AI 引用需另行核实。", "",
              "| 路径 | 结果 |", "|---|---|"]
    for path in checks:
        reason = escape(errors[path]).replace("|", " ").replace("\n", " ")
        report.append(f"| [{path}]({ORIGIN}{path}) | {reason or '200 · 与构建一致'} |")
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as output:
            print("\n".join(report), file=output)
    if pending:
        raise SystemExit(f"{len(pending)} public URLs failed verification")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["manifest", "verify"])
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    if args.action == "manifest":
        data = manifest(REPO / "source/out")
        args.file.write_text(json.dumps(data, indent=2))
        print(f"Checked {len(data)} public paths for post-deployment verification")
    else:
        verify(json.loads(args.file.read_text()))
        check_aliases()
