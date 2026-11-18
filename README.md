# ALFA project guide

A study site for the deployed ALFA / StockIntel system, built from the team's major-project report. Open `docs/index.html`
in a browser, or visit the GitHub Pages site.

To rebuild after the report changes:

    python3 -m venv .venv && .venv/bin/pip install markdown==3.7
    .venv/bin/python from_report.py && .venv/bin/python build.py

`from_report.py` keeps only the report's sections about the deployed system; `build.py` writes the pages, the glossary
and the search index into `docs/`; `assets/diagrams.js` draws the interactive architecture diagrams.
