#!/usr/bin/env python3
"""Refresh the "Writing" section of index.html with the latest three Substack posts.
Run it after publishing: python3 update-writing.py"""
import html, pathlib, re, subprocess
from email.utils import parsedate_to_datetime
from xml.etree import ElementTree

FEED = 'https://lucaluperto.substack.com/feed'
HERE = pathlib.Path(__file__).resolve().parent
COVERS = HERE / 'media' / 'writing'


def fetch(url):
    return subprocess.run(['curl', '-fsSL', '-m', '30', url], check=True, capture_output=True).stdout


cards = []
COVERS.mkdir(exist_ok=True)
for item in ElementTree.fromstring(fetch(FEED)).findall('.//item')[:3]:
    link = item.findtext('link')
    if not link.startswith('https://lucaluperto.substack.com/p/'):
        continue
    slug = re.sub(r'[^a-z0-9-]', '', link.rsplit('/', 1)[1])[:60]
    date = parsedate_to_datetime(item.findtext('pubDate'))
    summary = html.unescape(item.findtext('description') or '').strip().split('\n')[0]
    cover, picture = item.find('enclosure'), ''
    if cover is not None and cover.get('type', '').startswith('image'):
        (COVERS / f'{slug}.jpg').write_bytes(fetch(cover.get('url').replace('f_auto', 'w_800,h_450,c_fill,f_jpg')))
        picture = f'<img src="media/writing/{slug}.jpg" width="800" height="450" alt="" loading="lazy">'
    cards.append(f'''    <a class="post" href="{html.escape(link)}" target="_blank" rel="noopener">{picture}<span class="post-text"><time datetime="{date:%Y-%m-%d}">{date.day} {date:%B %Y}</time><b lang="it">{html.escape(html.unescape(item.findtext('title')).strip(), quote=False)}</b><span lang="it">{html.escape(summary, quote=False)}</span></span></a>''')

if not cards:
    raise SystemExit('No posts found: index.html was left as it is.')
page = HERE / 'index.html'
text, count = re.subn(r'(<!-- posts -->\n).*?(    <!-- /posts -->)', lambda m: m[1] + '\n'.join(cards) + '\n' + m[2], page.read_text(), flags=re.S)
if count != 1:
    raise SystemExit('The posts markers are missing from index.html.')
page.write_text(text)
print(f'{len(cards)} posts updated.')
