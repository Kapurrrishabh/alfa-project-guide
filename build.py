"""Builds the study site from content/*.md into docs/, which GitHub Pages serves.

    .venv/bin/python build.py

Every page works offline from file:// too: no external requests, no build tools beyond Python-Markdown.
"""
import html
import json
import re
import sys
from pathlib import Path

import markdown

HERE = Path(__file__).resolve().parent
CONTENT, OUT = HERE / "content", HERE / "docs"
EXTENSIONS = ["tables", "fenced_code", "toc", "md_in_html", "sane_lists", "attr_list"]
TERMS_HEADING = re.compile(r"^#+\s*Terms in this chapter\s*$", re.I | re.M)
TERM_LINE = re.compile(r"^\s*[-*]\s*(?:\*\*)?([^:*]+?)(?:\*\*)?\s*:\s*(.+)$")
MINUTES = re.compile(r"Reading time:\s*(?:about\s*)?(\d+)", re.I)


def chapters():
    files = sorted(CONTENT.glob("[0-9][0-9]-*.md"))
    if not files:
        sys.exit(f"no chapters in {CONTENT}: the writers put them there as NN-slug.md")
    found = []
    for path in files:
        text = path.read_text(encoding="utf-8")
        title = re.search(r"^#\s+(.+)$", text, re.M)
        if not title:
            sys.exit(f"{path.name} has no '# Title' line: add one as its first heading")
        minutes = MINUTES.search(text)
        found.append({"slug": path.stem, "file": path.stem + ".html", "title": title.group(1).strip(),
                      "minutes": int(minutes.group(1)) if minutes else 30, "text": text})
    return found


def terms(text, where):
    """The chapter's 'Terms in this chapter' list, as (term, meaning, chapter file)."""
    start = TERMS_HEADING.search(text)
    if not start:
        return []
    block = text[start.end():]
    stop = re.search(r"^#+\s", block, re.M)
    block = block[:stop.start()] if stop else block
    return [(m.group(1).strip(), m.group(2).strip(), where) for m in map(TERM_LINE.match, block.splitlines()) if m]


def page(title, body, nav, active, prev=None, nxt=None):
    links = "".join(f'<li><a href="{c["file"]}"{" class=active" if c["file"] == active else ""}>'
                    f'<span class="done" data-page="{c["file"]}"></span>{html.escape(c["title"])}</a></li>' for c in nav)
    pager = ""
    if prev or nxt:
        pager = '<nav class="pager">' + (f'<a href="{prev["file"]}">← {html.escape(prev["title"])}</a>' if prev else "<span></span>") \
                + (f'<a href="{nxt["file"]}">{html.escape(nxt["title"])} →</a>' if nxt else "<span></span>") + "</nav>"
    mark = f'<label class="mark"><input type="checkbox" data-mark="{active}"> I have read this page</label>' if prev or nxt else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · ALFA project guide</title><link rel="stylesheet" href="style.css"></head>
<body><div class="progress" id="progress"></div><header class="topbar"><button id="menu" type="button" aria-expanded="false" aria-controls="side">☰ Contents</button><a href="index.html">ALFA project guide</a><button id="theme" type="button" aria-label="Switch light or dark">◐</button></header>
<aside id="side"><a class="home" href="index.html">ALFA project guide</a>
<input id="search" type="search" placeholder="Search the guide" aria-label="Search the guide"><ol id="results"></ol>
<ol class="toc">{links}<li><a href="glossary.html"{" class=active" if active == "glossary.html" else ""}>Glossary</a></li></ol></aside>
<div class="scrim" id="scrim"></div><main>{body}{mark}{pager}</main><button id="top" type="button" aria-label="Back to top">↑</button><script src="search-index.js"></script><script src="diagrams.js"></script><script src="site.js"></script></body></html>"""


def main():
    found = chapters()
    OUT.mkdir(exist_ok=True)
    glossary, index = [], []
    for i, c in enumerate(found):
        body = markdown.markdown(c["text"], extensions=EXTENSIONS)
        prev = found[i - 1] if i else None
        nxt = found[i + 1] if i + 1 < len(found) else None
        (OUT / c["file"]).write_text(page(c["title"], body, found, c["file"], prev, nxt), encoding="utf-8")
        glossary += terms(c["text"], c["file"])
        plain = re.sub(r"<[^>]+>", " ", body)
        index.append({"file": c["file"], "title": c["title"], "text": re.sub(r"\s+", " ", html.unescape(plain))})
    if (HERE / "terms.json").exists():
        glossary += [(a, b, None) for a, b in json.loads((HERE / "terms.json").read_text(encoding="utf-8"))]
    seen, rows = set(), []
    for term, meaning, where in sorted(glossary, key=lambda t: t[0].lower()):
        if term.lower() in seen:
            continue
        seen.add(term.lower())
        rows.append(f'<dt id="{html.escape(re.sub(r"[^a-z0-9]+", "-", term.lower()))}">{html.escape(term)}</dt>'
                    f'<dd>{markdown.markdown(meaning)}' + (f' <a class="from" href="{where}">from this chapter</a>' if where else '') + '</dd>')
    (OUT / "glossary.html").write_text(page("Glossary", f"<h1>Glossary</h1><p>{len(rows)} terms, collected from every chapter.</p><dl>{''.join(rows)}</dl>",
                                            found, "glossary.html"), encoding="utf-8")
    total = sum(c["minutes"] for c in found)
    plan = "".join(f'<tr><td>{i + 1}</td><td><a href="{c["file"]}">{html.escape(c["title"])}</a></td><td>{c["minutes"]} min</td>'
                   f'<td><span class="done" data-page="{c["file"]}"></span></td></tr>' for i, c in enumerate(found))
    intro = (HERE / "intro.md").read_text(encoding="utf-8") if (HERE / "intro.md").exists() else ""
    home = (f"<h1>Understand the whole ALFA project in one night</h1>{markdown.markdown(intro, extensions=EXTENSIONS)}"
            f"<h2>The reading plan</h2><p>{len(found)} chapters, about {total // 60} h {total % 60} min of reading. Take a "
            f"10-minute break after every two chapters. Use the search box for any word, and the Glossary for every abbreviation.</p><table><thead><tr><th>#</th><th>Chapter</th><th>Time</th><th>Read</th></tr></thead><tbody>{plan}</tbody></table>")
    (OUT / "index.html").write_text(page("Start here", home, found, "index.html"), encoding="utf-8")
    (OUT / "search-index.js").write_text("window.SEARCH = " + json.dumps(index) + ";\n", encoding="utf-8")
    for asset in ("style.css", "site.js", "diagrams.js"):
        (OUT / asset).write_text((HERE / "assets" / asset).read_text(encoding="utf-8"), encoding="utf-8")
    (OUT / ".nojekyll").write_text("")
    print(f"built {len(found)} chapters, {len(rows)} glossary terms, {total} minutes into {OUT}")


if __name__ == "__main__":
    main()
