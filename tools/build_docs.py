"""Render README.md and the deck from their templates using evidence/headlines.json, so no number in either is typed.
Any `*.template.md` in notes_local/ (personal notes, not committed) is rendered the same way.

Usage: python3 tools/build_docs.py [path/to/markdown_to_pdf.py]
Writes README.md and deck/lendy-franchise-credit-deck.md; with the converter path it also writes the deck PDF
(styled by deck/deck.css). Fails if a placeholder is left unfilled or the README exceeds the evaluator's 9,000 characters.
"""
import json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
h = json.load(open(os.path.join(ROOT, "evidence", "headlines.json")))


def n(v):
    return f"{int(float(v)):,}"


def pct(v):
    return str(round(float(v) * 100, 1))  # same rounding as evidence/HEADLINES.md


values = dict(h)
values.update(
    top_rate_pct=pct(h["top_rate"]), top_rate_base_pct=pct(h["top_rate_base"]), test_rate_pct=pct(h["test_rate"]), cap_pct=pct(h["cap"]), cap_base_pct=pct(h["cap_base"]),
    chargeoffs_fmt=n(h["chargeoffs"]), resolved_fmt=n(h["resolved"]), loans_landed_fmt=n(h["loans_landed"]),
    lost_bn=f"{float(h['lost_musd']) / 1000:.2f}", pending_low_fmt=n(h["pending_low"]),
    ex_outlets_start_fmt=n(h["ex_outlets_start"]), ex_outlets_end_fmt=n(h["ex_outlets_end"]),
    pdf_pages_fmt=n(h["pdf_pages"]), pdf_tables_fmt=n(h["pdf_tables"]),
    fdd_auto=int(h["fdd_accepted"]) - int(h["fdd_recheck"]),
    fdd_review_plus_held=int(h["fdd_review"]) + int(h["fdd_held"]), demo_amount_fmt=n(h["demo_amount"]),
    # illustrative: $20M of franchise charge-offs a year, half of the flagged decile acted on
    avoided_musd=f"{20 * float(h['cap']) * 0.5:.1f}",
)


def render(template, out):
    text = open(os.path.join(ROOT, template), encoding="utf-8").read()
    text = re.sub(r"\[\[(\w+)\]\]", lambda m: str(values[m.group(1)]), text)
    left = re.findall(r"\[\[\w+\]\]", text)
    assert not left, f"unfilled placeholders in {template}: {left}"
    open(os.path.join(ROOT, out), "w", encoding="utf-8").write(text)
    print(f"wrote {out}: {len(text)} chars")
    return text


readme = render("README.template.md", "README.md")
assert len(readme) <= 9000, f"README.md is {len(readme)} characters; the evaluator reads only the first 9,000"
render(os.path.join("deck", "deck_template.md"), os.path.join("deck", "lendy-franchise-credit-deck.md"))
local = os.path.join(ROOT, "notes_local")
for name in sorted(os.listdir(local)) if os.path.isdir(local) else []:
    if name.endswith(".template.md"):
        render(os.path.join("notes_local", name), os.path.join("notes_local", name[: -len(".template.md")] + ".md"))
if len(sys.argv) > 1:
    deck = os.path.join(ROOT, "deck", "lendy-franchise-credit-deck.md")
    subprocess.run([sys.executable, sys.argv[1], "--input", deck, "--output", deck[:-3] + ".pdf", "--css", os.path.join(ROOT, "deck", "deck.css")], check=True)
    print("wrote deck PDF")
