"""Check exported internal page, media, script and download targets."""
from pathlib import Path
from urllib.parse import urlsplit, unquote, urljoin
from html.parser import HTMLParser
root = Path(__file__).resolve().parents[1] / 'source/out'
prefix = '/shanjialab/'
bad = set()
checked = set()
class Check(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for name,url in attrs:
            if name not in ('src','href','poster') or not url or url.startswith(('#','data:','blob:')): continue
            parsed=urlsplit(urljoin(current,url))
            if parsed.netloc != 'local.invalid':continue
            path=unquote(parsed.path)
            checked.add(path)
            file=root/path.removeprefix(prefix)
            if file.is_dir():file=file/'index.html'
            if not path.startswith(prefix) or not file.is_file():bad.add((str(page.relative_to(root)),path))
pages=list(root.rglob('index.html'))
assert not (root/'CNAME').exists()
for forbidden in ['benchmarks','catalog.json','data/healthbench','data/obligationbench','api','data/shanjia','assets/shanjia-charts']:
    assert not (root/forbidden).exists(), forbidden
for section in ['','papers','blog','hospital','evaluations']:
    assert (root/section/'index.html').is_file(),section
assert len(list((root/'blog').glob('*/index.html')))>=3
assert all(f.stat().st_size < 100_000_000 for f in root.rglob('*') if f.is_file())
for page in pages:
    current='https://local.invalid'+prefix+page.relative_to(root).as_posix()
    Check().feed(page.read_text())
for pair in sorted(bad): print(*pair)
print(len(pages),'pages,',len(checked),'targets,',len(bad),'errors')
raise SystemExit(bool(bad))
