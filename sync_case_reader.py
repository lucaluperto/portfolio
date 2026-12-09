"""Refresh the shared Azzurro reader after editing a standalone case page."""
from pathlib import Path
from html import escape
import re

ROOT = Path(__file__).resolve().parent
HUB = ROOT / "azzurro-ads.html"
CASES = (
    ("lead", "azzurro-lead-campaign.html", "Summer lead campaign"),
    ("meta", "azzurro-ads-2025.html", "Forte Family Village ads"),
    ("crm", "azzurro-email-crm.html", "Winter newsletter"),
    ("creator", "comedy-week.html", "Comedy Week & creators"),
    ("social", "azzurro-content.html", "Hotel social content"),
    ("caribe", "caribe-bay.html", "Caribe Bay"),
)


def render_case(key, filename, title):
    source = (ROOT / filename).read_text()
    article = source.split('<main class="case-page">', 1)[1].split('</main>', 1)[0].strip()
    # Only the outer article has the page breadcrumb and related-project footer.
    content = article.split('</nav>', 1)[1].rsplit('<nav class="story-links related"', 1)[0]
    content = content.replace('<h1>', '<h2 class="reader-title">').replace('</h1>', '</h2>')
    content = content.replace('preload="metadata"', 'preload="none"')
    content = re.sub(r'<img\b(?![^>]*\bloading=)', '<img loading="lazy"', content)
    content = content.replace('href="azzurro-ads.html#', 'href="#')
    options = ''.join(
        f'<option value="{other}"{" selected" if key == other else ""}>{escape(label)}</option>'
        for other, _, label in CASES
    )
    style = ' creator-case' if key == 'creator' else ''
    return f'''<section id="case-{key}" class="reader-case{style}" aria-label="{escape(title)}" data-reader-case="{key}" tabindex="-1">
<div class="reader-tools"><a href="#case-studies">↑ All cases</a>
<label hidden>Switch case <select>{options}</select></label></div>
{content}
<a class="reader-return" href="#case-studies">↑ All Azzurro cases</a></section>'''


if __name__ == "__main__":
    start, end = "<!-- case reader: begin -->", "<!-- case reader: end -->"
    before, remainder = HUB.read_text().split(start)
    _, after = remainder.split(end)
    cases = "\n".join(render_case(*case) for case in CASES)
    HUB.write_text(f"{before}{start}\n{cases}\n{end}{after}")
