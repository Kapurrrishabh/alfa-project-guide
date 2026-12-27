# ALFA project guide

A study site that explains the ALFA / StockIntel system in plain English: what it does, how each part works, and what was measured. It is built from the team's major-project report.

**Read it: [kapurrrishabh.github.io/alfa-project-guide](https://kapurrrishabh.github.io/alfa-project-guide/)**

The system itself is in [ALFA-Adaptive-Learning-Framework-for-Agents](https://github.com/Kapurrrishabh/ALFA-Adaptive-Learning-Framework-for-Agents).

## What is in it

1. What the project is
2. How the system is designed
3. How it is built, tested and deployed
4. What was measured
5. What it achieves, and its limits
6. Code map and the libraries used

It also has a glossary, a search, interactive architecture diagrams, and a reading progress that stays in your browser. Reading everything takes about an hour and a half.

To read it offline, clone the repository and open `docs/index.html` in a browser.

## Change the site

The site is plain HTML in `docs/`, made by a Python script. Don't edit `docs/` by hand.

```bash
python3 -m venv .venv && .venv/bin/pip install markdown==3.7
.venv/bin/python build.py
```

| File | Role |
|---|---|
| `content/` | The text of the pages, in Markdown |
| `intro.md` | The start page |
| `terms.json` | The glossary |
| `assets/` | Styles, search and page behaviour. `diagrams.js` draws the diagrams |
| `build.py` | Turns all of this into `docs/`, with the search index |
| `from_report.py` | Creates `content/` and `terms.json` again from the report. It needs the report's source in `~/Desktop/ALFA_Report`, which is not in this repository |
