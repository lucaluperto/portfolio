# Luca Luperto · Portfolio

Case studies in growth and digital marketing, published at **[lucaluperto.it](https://lucaluperto.it)**.

| Case study | What it shows |
|---|---|
| [Comedy Week](https://lucaluperto.it/comedy-week.html) | Creator programme and wider collaboration archive: 65 main Reels, 34 profiles; approximately 35.41M public views across 61 visible counters (9 December 2026) |
| [Azzurro Club](https://lucaluperto.it/azzurro-ads.html) | Moving a 13-hotel group from OTAs to direct bookings (20% → 70% of revenue) |
| [Italy Food PRN](https://lucaluperto.it/italy-food-prn.html) | Zero to 80,000 followers by rebuilding content production |
| [Kolms Creative](https://lucaluperto.it/kolms-creative.html) | A content service for luxury hotels, built and sold to 30+ clients |

## How it's built

Plain static HTML, CSS and JavaScript hosted on GitHub Pages. The production pages, styles, scripts, images and CSV datasets currently live in the repository root.

The HTML files are the current source of truth. `build.py` is a legacy generator from an earlier directory structure and must not be run against the production branch until it has been refactored; it still expects `data/` and `assets/` directories that no longer exist.

The current creator case uses `azzurro-creators-snapshot.json`: 65 main Reels plus 9 additional live-show/activity videos. Views are cumulative public counters observed on 9 December 2026, rounded where Instagram abbreviates them, with four missing values. Season grouping follows publication date. `comedy-week.csv` is retained as a narrower historical dataset and must not be added to the new snapshot. The case page is authored HTML; do not run the legacy `build.py`.

Contact: lucaluperto99@gmail.com · [LinkedIn](https://www.linkedin.com/in/lupertoluca)
