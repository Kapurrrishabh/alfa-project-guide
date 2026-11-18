"""Turns the major-project report's chapters into the site's pages (content/NN-slug.md), keeping only the sections
about the deployed system, and its List of Abbreviations into terms.json for the glossary.

    .venv/bin/python from_report.py

The report's own markup is converted: "!fig path | caption | width" figures, "!eq path" equations, "Table: caption {#id}"
tables, [[fig:id]] / [[tab:id]] / [[eq:id]] cross-references and [@key] citations.
"""
import json
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPORT = Path.home() / "Desktop" / "ALFA_Report"
PARTS = REPORT / "build" / "parts"
CONTENT, FIGURES = HERE / "content", HERE / "docs" / "figures"
# Figures drawn again as tappable, playable diagrams by assets/diagrams.js; the original image stays one tap away
INTERACTIVE = {"architecture", "control_flow", "answer_path", "deployment", "dataflow"}
WORDS_A_MINUTE = 150      # a careful study pace, slower than reading for pleasure

# (page file, its title, the report part, the section numbers to drop (the parts that are not the deployed system),
#  and the report's chapter number, which numbers its figures, tables and equations as the headings do)
PAGES = [
    ("01-project.md", "What the project is", "01_intro.md", {"1.3", "1.4"}, "1"),
    ("02-design.md", "How the system is designed", "03_design.md", {"3.3.6.1"}, "3"),
    ("03-implementation.md", "How it is built, tested and deployed", "04_impl_test.md", set(), "4"),
    ("04-results.md", "What was measured", "05_results.md", {"5.1.2", "5.1.5", "5.1.7", "5.4"}, "5"),
    ("05-achievements.md", "What it achieves, and its limits", "06_conclusion.md", {"6.2", "6.4"}, "6"),
    ("06-appendices.md", "Code map and the libraries used", "08_appendices.md", set(), "A"),
]
HEADING = re.compile(r"^(#{1,4})\s+(?:([0-9][0-9.]*)\s+)?(.*)$")
# Exact edits for the deployed-only cut, each of which must match once: the live hostname, and what was never
# deployed. Deleting an equation would renumber the ones after it, so its passage gets a numbered heading PAGES drops.
EDITS = {
    "03_design.md": [(r"\*\*Version 3: slot markers\.\*\*.*?\n!fig figures/diagrams/v3_slots\.png[^\n]*\n", ""),
                     (r"\n(?=Preference training used DPO)", "\n#### 3.3.6.1 Preference training and the verified loop\n\n"),
                     (r"Search started with BM25 (\(\[\[eq:bm25\]\]\) \[@robertson2009\]); the served search ranks",
                      r"Concept questions are matched to lessons with BM25 \1; passage search ranks")],
    "01_intro.md": [(r"\n\*\*Organisation\.\*\*[^\n]*", ""), (r"\n- \*\*Evidence must be copyable:\*\*[^\n]*", "")],
    "04_impl_test.md": [(r" \(Section 1\.4\.2\)", ""), (r" served at [a-z0-9.-]+\.duckdns\.org and started on demand", " started on demand"),
                        (r"; and generator v3\.", "."), (r"Rule fixed for v3; a trend guard", "A trend guard"),
                        (r"; the rebuilt v3 rows have none", ""), (r"\n\| v3 training rows \|[^\n]*", ""),
                        (r"\n\| Prose collided with a fact name \|[^\n]*", ""),
                        (r" An earlier version ran on Render[^\n]*suspended\.", ""), (r"\n\| Free-tier limits \|[^\n]*", ""),
                        (r"\n\| Stack Exchange Q&A \|[^\n]*", ""),
                        (r"\*\*Data and this report:\*\* the collector honours each site's robots\.txt; the report holds the "
                         r"students' roll numbers, so it is not uploaded anywhere\.", "**Data:** the collector honours each site's robots.txt.")],
    "05_results.md": [(r"reports every measured result, iteration by iteration, in the order the work was done\. Each table lists "
                       r"what changed between iterations, so the progress and the dead ends are both visible\.",
                       "reports the measured results behind the deployed system."),
                      (r"The same ablation then", "An evidence ablation"), (r" \(58 times the Stack Exchange cost\)", ""),
                      (r"\[\[tab:arms\]\] lists the iterations that followed",
                       "[[tab:arms]] gives the run that was served until generator v2 replaced it"),
                      (r"Table: Iterations of the advisory generator", "Table: The advisory generator served before generator v2"),
                      (r"\n\| Run 1 \|.*?\n\| A2 final \(served\) \| Same run, last checkpoint \|",
                       "\n| A2 final (served) | Chat register + frozen encoder, last checkpoint |"),
                      (r"Three findings came out of these iterations\.", "Two findings came out of the training runs."),
                      (r", without the 600-million-token corpus we had planned to collect", ""),
                      (r"In both chat-register arms,", "In both chat-register arms (A1 with a trainable encoder, A2 with it frozen),"),
                      (r"\n\n\*\*3\. Copying appears suddenly\.\*\*[^\n]*", ""),
                      (r"An earlier build's session \([^\n]*?0\.99962\. With the router and the combined checkpoint, the next session "
                       r"over a live WebSocket", "A session over a live WebSocket, with the router and the combined checkpoint,"),
                      (r"\*\*Best-of-k Does Not Pay\.\*\*[^\n]*\n\n[^\n]*\n\n", ""),
                      (r"\n\| C1 \|[^\n]*\n\| C1a \|[^\n]*", ""),
                      (r"\[\[tab:nli\]\] compares the faithfulness gates, among them the FactCG checker \[@factcg2025\],",
                       "[[tab:nli]] scores the served faithfulness gate,"),
                      (r"\n\| Word-pattern verdict check \(branch\) \|[^\n]*", ""),
                      (r"\n\| Binders \+ FactCG \(fp32\) \|[^\n]*\n\| Binders \+ FactCG \(int8\) \|[^\n]*\n\n† Recorded as 206;[^\n]*", ""),
                      (r"The ranking changed with the note's wording: a 1\.7B open model won on 20-day notes \(21/24\) but fell to "
                       r"12/24 on 10-day notes\. ", "")],
    "06_conclusion.md": [(r" A slot-marker v3 .*?\(Section 5\.1\.5\)\.", ""),
                         (r" Changing the weights from community preferences did not help, because half the corpus stated figures "
                          r"its evidence did not contain\.", ""),
                         (r"the router \(novel shapes 67% → 90%, exact match 33\.5% → 74\.5% by rewriting into the routed phrasing\)",
                          "the router (right and past the cut on a held-out half: 52 → 70 of 125 questions)"),
                         (r"Half the Stack Exchange corpus stated unsupported figures; filtering it did what DPO and RAFT could not "
                          r"\(41\.0% → 11\.3%\), and training", "Training"),
                         (r"\n\| A probe that leaked \|[^\n]*", ""), (r"\n\| A plateau that looks like a limit \|[^\n]*", ""),
                         (r"\n\| Noise minima \|[^\n]*", ""), (r"\n\| Reward hacking \|[^\n]*", ""),
                         (r"\n\| Leaked validation rows \|[^\n]*", "")],
}


def kept(lines, dropped):
    """For each line, whether it is outside every dropped section; a section ends at the next heading of its level or
    higher. Dropped lines still count towards figure, table and equation numbers, so the numbers match the printed report."""
    out, skip_level = [], None
    for line in lines:
        m = HEADING.match(line)
        if m:
            level, number = len(m.group(1)), m.group(2) or ""
            if skip_level is not None and level <= skip_level:
                skip_level = None
            if skip_level is None and number.rstrip(".") in dropped:
                skip_level = level
        out.append(skip_level is None)
    return out


def figure_html(spec, label, page_no, counter):
    parts = []
    for one in spec.split("||"):
        path, caption = [p.strip() for p in one.split("|")[:2]]
        stem = Path(path).stem
        keyed = re.match(r"^(.*?)\s*\{#([\w-]+)\}\s*$", caption)
        caption, key = (keyed.group(1), keyed.group(2)) if keyed else (caption, stem)
        counter["fig"] += 1
        number = f"{page_no}.{counter['fig']}"
        label[("fig", key)] = f"Figure {number}"
        target = FIGURES / Path(path).relative_to("figures")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(REPORT / path, target)
        if stem in INTERACTIVE:
            parts.append(f'<figure id="fig-{key}" class="interactive"><div class="diagram" data-diagram="{stem}"></div>'
                         f"<figcaption><strong>Figure {number}.</strong> {caption} (interactive)</figcaption>"
                         f'<details class="original"><summary>The report\'s original figure</summary>'
                         f'<img src="{path}" alt="{caption}" loading="lazy"></details></figure>')
            continue
        parts.append(f'<figure id="fig-{key}"><img src="{path}" alt="{caption}" loading="lazy">'
                     f"<figcaption><strong>Figure {number}.</strong> {caption}</figcaption></figure>")
    return "\n".join(parts)


def convert(lines, keep, page_no, label):
    """Markdown the site's builder reads; `label` collects every kept figure, table and equation id with its number."""
    out, counter, i = [], {"fig": 0, "tab": 0, "eq": 0}, 0
    while i < len(lines):
        line = lines[i]
        if line.startswith("!fig "):
            if keep[i]:
                out += ["", figure_html(line[5:], label, page_no, counter), ""]
            else:
                counter["fig"] += len(line.split("||"))
        elif line.startswith("!eq "):
            counter["eq"] += 1
            if keep[i]:
                path = line[4:].strip()
                stem = Path(path).stem
                label[("eq", stem)] = f"Equation {page_no}.{counter['eq']}"
                target = FIGURES / Path(path).relative_to("figures")
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(REPORT / path, target)
                out += ["", f'<p class="eq" id="eq-{stem}"><img src="{path}" alt="Equation {page_no}.{counter["eq"]}">'
                            f"<span>({page_no}.{counter['eq']})</span></p>", ""]
        elif re.match(r"^Table!?:", line):
            m = re.match(r"^Table(!?):\s*(.*?)\s*(?:\{#([\w-]+)\})?\s*$", line)
            shown, numbered = keep[i], m.group(1) != "!"
            if numbered:
                counter["tab"] += 1
            number = f"{page_no}.{counter['tab']}"
            if shown and numbered:
                if m.group(3):
                    label[("tab", m.group(3))] = f"Table {number}"
                anchor = f' id="tab-{m.group(3)}"' if m.group(3) else ""
                out += ["", f'<p class="caption"{anchor}><strong>Table {number}.</strong> {m.group(2)}</p>', ""]
            i += 1
            while i < len(lines) and lines[i].startswith("[widths"):
                i += 1
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(lines[i])
                i += 1
            if shown:
                if rows and not re.match(r"^\|\s*:?-{3,}", rows[1] if len(rows) > 1 else ""):
                    rows.insert(1, "|" + "---|" * (rows[0].count("|") - 1))
                out += [""] + rows + [""]
            continue
        elif keep[i]:
            out.append(line)
        i += 1
    return out


def linked(text, here, label, where):
    def ref(m):
        kind, key = m.group(1), m.group(2)
        if (kind, key) not in label:
            return {"fig": "a figure", "tab": "a table", "eq": "an equation"}[kind] + " in the full report"
        page = where[(kind, key)]
        href = f"#{kind}-{key}" if page == here else f"{page.replace('.md', '.html')}#{kind}-{key}"
        return f"[{label[(kind, key)]}]({href})"
    text = re.sub(r"\[\[(fig|tab|eq):([\w-]+)\]\]", ref, text)
    return re.sub(r"\s?\[@[^\]]+\]", "", text)


def main():
    CONTENT.mkdir(exist_ok=True)
    if FIGURES.exists():
        shutil.rmtree(FIGURES)
    label, where, drafts = {}, {}, []
    for name, title, part, dropped, page_no in PAGES:
        text = (PARTS / part).read_text(encoding="utf-8")
        for pattern, replacement in EDITS.get(part, []):
            text, n = re.subn(pattern, replacement, text, flags=re.S)
            if n != 1:
                raise SystemExit(f"{part}: the edit {pattern!r} matched {n} times, not once: the report changed, so fix EDITS")
        lines = text.splitlines()
        if lines and HEADING.match(lines[0]) and HEADING.match(lines[0]).group(1) == "#":
            lines = lines[1:]
        before = set(label)
        body = convert(lines, kept(lines, dropped), page_no, label)
        for key in set(label) - before:
            where[key] = name
        drafts.append((name, title, body))
    for name, title, body in drafts:
        text = linked("\n".join(body), name, label, where)
        minutes = max(5, round(len(re.sub(r"<[^>]+>", " ", text).split()) / WORDS_A_MINUTE))
        (CONTENT / name).write_text(f"# {title}\n\nReading time: {minutes} minutes\n\n{text}\n", encoding="utf-8")
        print(f"{name}: {minutes} min")
    front = (PARTS / "00_front.md").read_text(encoding="utf-8")
    start = front.index("LIST OF ABBREVIATIONS") if "LIST OF ABBREVIATIONS" in front else front.upper().index("ABBREVIATIONS")
    rows = re.findall(r"^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$", front[start:], re.M)
    pages = " ".join((CONTENT / name).read_text(encoding="utf-8") for name, *_ in PAGES)
    terms = [(a, b) for a, b in rows if not set(a) <= set("-: ") and a.lower() not in ("abbreviation", "term")
             and re.search(rf"(?<![\w-]){re.escape(a)}(?![\w-])", pages)]
    (HERE / "terms.json").write_text(json.dumps(terms, indent=1), encoding="utf-8")
    print(f"{len(terms)} abbreviations")


if __name__ == "__main__":
    main()
