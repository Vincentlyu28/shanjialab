"""Check exported internal page, media, script and download targets."""
from pathlib import Path
from urllib.parse import urlsplit, unquote, urljoin
from html.parser import HTMLParser
from html import unescape
from xml.etree import ElementTree as ET
import json
import struct
root = Path(__file__).resolve().parents[1] / 'source/out'
prefix = '/'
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
evaluation = root / "data/lab-results/2026-09"
assert not (evaluation / "answers").exists(), "Legacy raw answer URLs must not be published"
assert not (evaluation / "previews").exists(), "Previous long previews must not be published"
previews = list((evaluation / "previews-66").glob("*.json"))
assert len(previews) == 210
for file in previews:
    record = json.loads(file.read_text())
    assert set(record) == {"sample_id", "track", "product_id", "specialty", "run", "prompt_preview", "answer_preview"}
    assert all(isinstance(record[k], str) and 1 <= len(record[k]) <= 96 for k in ("prompt_preview", "answer_preview"))
print("Protected evaluation assets: 210 previews, no full-text files")
for section in ['','blog','hospital','evaluations','about','pharma','pharma/drugs','pharma/mounjaro','pharma/wegovy','pharma/muyouda','pharma/compare','pharma/studies','pharma/evaluations']:
    assert (root/section/'index.html').is_file(),section
assert len(list((root/'blog').glob('*/index.html')))>=3
about = (root/'about/index.html').read_text()
assert all(text in about for text in ('庞俊杰', '吕坤', '山甲医生', '/assets/about/fuji-street.webp'))
assert '首次联系请勿发送可识别患者身份的资料。' not in about
for file in ('vincent-lyu.webp', 'junjie-pang.webp', 'fuji-street.webp'):
    assert (root/'assets/about'/file).is_file(), file
assert (root/'assets/vincent-wechat.webp').is_file()

assert all(f.stat().st_size < 100_000_000 for f in root.rglob('*') if f.is_file())
for page in pages:
    current='https://local.invalid'+prefix+page.relative_to(root).as_posix()
    Check().feed(page.read_text())
# Verify SEO artifacts before the workflow can publish.
origin = 'https://www.shanjialab.com'
robots = (root/'robots.txt').read_text()
assert 'User-agent: OAI-SearchBot' in robots and 'Sitemap: '+origin+'/sitemap.xml' in robots
ns = {'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
sitemap = ET.parse(root/'sitemap.xml')
urls = [node.text for node in sitemap.findall('s:url/s:loc', ns)]
expected = {origin+'/' + (section+'/' if section else '') for section in ['', 'evaluations', 'doctors', 'hospital', 'blog', 'about']}
expected.update(origin+'/blog/'+p.parent.name+'/' for p in (root/'blog').glob('*/index.html'))
expected.update(origin+'/'+p.parent.relative_to(root).as_posix()+'/' for p in (root/'about').glob('*/index.html'))
expected.update(origin+'/'+p.parent.relative_to(root).as_posix()+'/' for p in (root/'hospital/tools').glob('*/index.html'))
expected.update(origin+'/'+p.parent.relative_to(root).as_posix()+'/' for p in (root/'pharma').rglob('index.html') if p.parent.name!='search')
expected.update(origin+'/'+p.parent.relative_to(root).as_posix()+'/' for p in (root/'en').rglob('index.html') if p.parent.relative_to(root).as_posix()!='en/pharma/search')
assert set(urls) == expected and len(urls) == len(expected), ('Sitemap URL mismatch', urls, sorted(expected))
# Verify the RSS feed and article update dates against the published index.
from datetime import date
from email.utils import parsedate_to_datetime
blog_index = json.loads((root.parent/'data/blog/index.json').read_text())
article_dates = {origin + prefix + '/blog/' + post['slug'] + '/': post.get('updatedAt') or post['publishedAt'] for post in blog_index for prefix in ('', '/en')}
posts = {post['slug']: post for post in blog_index}
records = json.loads((root.parent/'data/blog/articles.json').read_text())
assert len(posts) == len(records) == len(blog_index) and posts, 'Duplicate or missing articles'
assert {r['slug'] for r in records} == set(posts), 'Blog archive and article records differ'
for record in records:
    for field in ('title', 'author', 'excerpt', 'publishedAt', 'updatedAt', 'category'):
        assert record[field] == posts[record['slug']][field], (record['slug'], field)
assert set(article_dates) <= set(urls), 'Missing article URLs in sitemap'
for node in sitemap.findall('s:url', ns):
    url = node.findtext('s:loc', namespaces=ns)
    if url in article_dates:
        lastmod = node.findtext('s:lastmod', namespaces=ns)
        assert lastmod and date.fromisoformat(lastmod[:10]).isoformat() == article_dates[url], (url, lastmod)
feed = ET.parse(root/'feed.xml').getroot()
assert feed.tag == 'rss' and feed.attrib.get('version') == '2.0'
items = feed.findall('channel/item')
assert len(items) == len(blog_index)
assert {item.findtext('link') for item in items} == {origin + '/blog/' + post['slug'] + '/' for post in blog_index}
assert all(item.findtext('guid') == item.findtext('link') and item.findtext('title') and parsedate_to_datetime(item.findtext('pubDate')) for item in items)
for item in items:
    post = posts[item.findtext('link').rstrip('/').split('/')[-1]]
    assert item.findtext('title') == post['title'], post['slug']
    assert item.findtext('{http://purl.org/dc/elements/1.1/}creator') == post['author'], post['slug']
    content = item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded')
    assert content and len(content) > 100 and item.findtext('link') in content, post['slug']
    record = next(r for r in records if r['slug'] == post['slug'])
    body = [block['text'] for s in record.get('sections') or [] for block in s['blocks'] if block['type'] == 'paragraph']
    body += record['intro'] + [p for voice in record['voices'] for p in voice['paragraphs']] + record['reflection']
    plain = unescape(content)
    assert body and all(paragraph in plain for paragraph in body), post['slug']
    assert parsedate_to_datetime(item.findtext('pubDate')).date().isoformat() == post['publishedAt'], post['slug']
# Protect both the conventional favicon path and the square logo used in metadata.
ico = (root/'favicon.ico').read_bytes()
reserved, image_type, count = struct.unpack_from("<HHH", ico)
assert (reserved, image_type, count) == (0, 1, 5)
assert {(ico[6 + 16*i], ico[7 + 16*i]) for i in range(count)} == {(16,16),(24,24),(32,32),(48,48),(64,64)}
for icon_path, size in [('favicon-96.png', 96), ('assets/shanjia-logo-search.png', 256)]:
    data = (root/icon_path).read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II', data, 16) == (size, size), icon_path
class SEO(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.canonicals = []
        self.lang = None
        self.icons = set()
        self.alternates = {}
        self.ld = []
        self.in_ld = False
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.links.add(attrs.get('href'))
        if tag == 'html':
            self.lang=attrs.get('lang')
        if tag == 'link' and 'icon' in attrs.get('rel','').split():
            self.icons.add(attrs.get('href'))
        if tag == 'link' and 'canonical' in attrs.get('rel','').split():
            self.canonicals.append(attrs.get('href'))
        if tag == 'link' and attrs.get('hreflang'):
            self.alternates[attrs['hreflang']] = attrs.get('href')
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.in_ld = True
            self.ld.append('')
    def handle_data(self, data):
        if self.in_ld:
            self.ld[-1] += data
    def handle_endtag(self, tag):
        if tag == 'script':
            self.in_ld = False
assert not (root/'papers').exists(), 'Paper Reviews must not be publicly exported'
assert not (root/'assets/paper-covers').exists(), 'Paper covers must not be publicly exported'
assert not any(urlsplit(u).path.startswith('/papers/') for u in urls), 'Paper Reviews in sitemap'
for url in urls:
    file = root / unquote(urlsplit(url).path).lstrip('/') / 'index.html'
    seo = SEO()
    seo.feed(file.read_text())
    assert seo.lang == ('en' if urlsplit(url).path.startswith('/en/') else 'zh-CN'), (file,seo.lang)
    assert seo.canonicals == [url], (file, seo.canonicals, url)
    assert not any(href and urlsplit(href).path.startswith('/papers/') and urlsplit(href).netloc in ('', 'www.shanjialab.com', 'shanjialab.com') for href in seo.links), ('Retired paper link', file)
    assert {"/favicon.ico", "/favicon-96.png"} <= seo.icons, (file, seo.icons)
    zh = origin + urlsplit(url).path.removeprefix('/en') if url.startswith(origin+'/en/') else url
    en = origin+'/en'+urlsplit(zh).path
    if zh in urls and en in urls:
        assert seo.alternates == {'zh-CN': zh, 'en': en, 'x-default': zh}, (file, seo.alternates)
    else:
        assert not seo.alternates, (file, 'No translated version', seo.alternates)
    if zh == origin+'/doctors/':
        prefix = '/en' if url == en else ''
        assert {prefix+'/hospital/#hospital-directory', prefix+'/about/#join'} <= seo.links, file
        assert '<form' not in file.read_text(), ('Account forms must stay on the hosted service', file)
        community = 'https://shanjia-community.onrender.com/hospital/'
        assert {community + path for path in ('join/', 'join/#register', 'submit/', 'compose/?type=post', 'compose/?type=video')} <= seo.links, file
    if zh == origin+'/hospital/':
        assert 'https://shanjia-community.onrender.com/hospital/submit/' in seo.links, file
    if url == origin+'/en/':
        typed = {json.loads(data).get('@type'):json.loads(data) for data in seo.ld}
        assert {'Organization','WebSite','WebPage'} <= typed.keys()
        assert typed['Organization']['@id'] == origin+'/#organization'
        assert typed['Organization']['name'] == 'PangolinLab' and typed['Organization']['logo'] == origin+'/assets/shanjia-logo-search.png'
        assert typed['WebSite']['@id'] == origin+'/#website'
        assert typed['WebPage']['url'] == url and typed['WebPage']['inLanguage'] == 'en'
        assert typed['WebPage']['isPartOf']['@id'] == origin+'/#website'
        assert typed['WebPage']['about']['@id'] == origin+'/#organization'
    if url in (origin+'/blog/', origin+'/en/blog/'):
        archive = next(d for d in map(json.loads,seo.ld) if d.get('@type') == 'CollectionPage')
        assert archive['url'] == url and archive['inLanguage'] == seo.lang, file
        entries = archive['mainEntity']['itemListElement']
        assert [e['item']['url'] for e in entries] == [url + p['slug'] + '/' for p in blog_index], file
        assert [e['position'] for e in entries] == list(range(1,len(blog_index)+1))
    if '/blog/' in url and url.rstrip('/').split('/')[-1]!='blog':
        article = next(d for d in map(json.loads, seo.ld) if d.get('@type') == 'Article')
        post = posts[file.parent.name]
        directory = url.rsplit('/',2)[0] + '/'
        assert article['@id'] == url+'#article' and article['isPartOf']['@id'] == directory+'#archive'
        i = list(posts).index(file.parent.name)
        for other in blog_index[max(0,i-1):i+2]:
            if other['slug'] != file.parent.name:
                assert urlsplit(directory).path + other['slug'] + '/' in seo.links, file
        assert article['url'] == article['mainEntityOfPage']['@id'] == url, file
        assert article['datePublished'] == post['publishedAt'] and article['dateModified'] == post['updatedAt'], file
        assert article['inLanguage'] == seo.lang, file
        if seo.lang == 'zh-CN':
            assert article['author']['name'] == post['author'] and article['headline'] == post['title'], file
    if '/about/' in url and url.rstrip('/').split('/')[-1] in ('vincent-lyu','junjie-pang'):
        profile=next(d for d in map(json.loads,seo.ld) if d.get('@type')=='ProfilePage')
        assert profile['url']==url and profile['mainEntity']['@type']=='Person',file
        assert profile['mainEntity']['@id']==origin+'/about/'+url.rstrip('/').split('/')[-1]+'/#person',file
    if url == origin+'/':
        types = {json.loads(data).get('@type') for data in seo.ld}
        assert {'Organization','WebSite'} <= types, types
        org = next(d for d in map(json.loads, seo.ld) if d.get('@type') == 'Organization')
        assert org['logo'] == origin+'/assets/shanjia-logo-search.png'
        website = next(d for d in map(json.loads, seo.ld) if d.get('@type') == 'WebSite')
        assert website['url'] == url and website['name'] == '山甲实验室'
        assert website['alternateName'] == ['PangolinLab', 'Shanjia Lab']
        assert '山甲实验室｜独立医疗 AI 测评与研究' in file.read_text()
print(len(urls), 'SEO URLs verified, canonical and sitemap consistent')
for pair in sorted(bad): print(*pair)
print(len(pages),'pages,',len(checked),'targets,',len(bad),'errors')
raise SystemExit(bool(bad))
