"""Ask every benchmark question through the Genie Conversation API and compare with the trusted SQL result."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ws import genie_ask, md_table, sql

SPACE = os.environ.get("LENDY_GENIE_SPACE_ID", "01f1ec16b7291c0ab39a4584e55d1f2a")


def norm(rows, scale=1.0, digits=3):
    def v(x):
        try:
            return round(float(x) * scale, digits)
        except (TypeError, ValueError):
            return str(x)
    return sorted([tuple(sorted(map(str, map(v, r)))) for r in rows])


def same_as_percent(erows, grows):
    """True when Genie returned the same rates expressed as percentages (x100) instead of fractions."""
    def split(rows, scale):
        out = []
        for r in rows:
            nums, strs = [], []
            for x in r:
                try:
                    nums.append(round(float(x) * scale, 1))
                except (TypeError, ValueError):
                    strs.append(str(x))
            out.append((tuple(sorted(strs)), tuple(sorted(nums))))
        return sorted(out)
    return bool(grows) and split(erows, 100.0) == split(grows, 1.0)


def values(rows):
    return {x for r in norm(rows) for x in r}


def contains_expected(erows, grows):
    """True when every expected text value and every expected number (as given, or x100 as a percentage)
    appears in Genie's result: the same answer with extra columns and rates shown as percentages."""
    def split(rows):
        nums, strs = [], set()
        for r in rows:
            for x in r:
                try:
                    nums.append(float(x))
                except (TypeError, ValueError):
                    strs.add(str(x))
        return nums, strs
    en, es = split(erows)
    gn, gs = split(grows)
    if not grows or not es <= gs or len(grows) != len(erows):
        return False
    return all(any(abs(g - e) <= 0.0006 or abs(g - e * 100) <= 0.06 for g in gn) for e in en)


def run():
    qs = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "genie", "questions.json")))
    results = []
    for q in qs:
        ecols, erows = sql(q["sql"])
        status, gsql, gcols, grows, text = genie_ask(SPACE, q["q"])
        if norm(erows) == norm(grows):
            verdict = "MATCH"
        elif grows and values(erows) <= values(grows):
            verdict = "MATCH (extra columns)"
        elif same_as_percent(erows, grows):
            verdict = "MATCH (same values, shown as percent)"
        elif contains_expected(erows, grows):
            verdict = "MATCH (extra columns, rates shown as percent)"
        else:
            verdict = "MISMATCH"
        results.append(dict(question=q["q"], verdict=verdict, status=status, expected=(ecols, erows),
                            genie=(gcols, grows), genie_sql=gsql, text=text))
        print(verdict, "|", q["q"], file=sys.stderr)
    return results


def render(results):
    ok = sum(r["verdict"].startswith("MATCH") for r in results)
    out = [f"**{ok} of {len(results)} benchmark questions: Genie's result matches the trusted SQL result.**", "",
           "| # | Question | Verdict |", "|---|---|---|"]
    out += [f"| {i} | {r['question']} | {r['verdict']} |" for i, r in enumerate(results, 1)]
    for i, r in enumerate(results, 1):
        out += ["", f"### {i}. {r['question']}", f"Verdict: **{r['verdict']}** (Genie status {r['status']})", "",
                "Expected (trusted SQL):", md_table(*r["expected"], limit=6), "", "Genie returned:",
                md_table(*r["genie"], limit=6) if r["genie"][1] else f"_no rows_ {r['text'] or ''}", "",
                "Genie SQL: `" + " ".join((r["genie_sql"] or "none").split())[:420] + "`"]
    return "\n".join(out)


if __name__ == "__main__":
    print(render(run()))
