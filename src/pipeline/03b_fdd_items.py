"""Locate the body of selected FDD Items inside the raw filing text.

An FDD repeats "Item 20" in its cover pages, table of contents, cross-references and exhibits. The body is the
first match of the Item number followed by its official title (16 CFR 436.5) that is followed, at a plausible
distance, by the next Item's titled heading. Table-of-contents entries fail the distance test.
The logic lives inside the UDF so it is shipped to the workers with the function.
"""
from pyspark import pipelines as dp
from pyspark.sql import functions as F
from pyspark.sql.types import MapType, StringType


@F.udf(MapType(StringType(), StringType()))
def split_sections_udf(text):
    import re

    # item number -> official title pattern
    titles = {
        3: r"LITIGATION", 4: r"BANKRUPTCY", 5: r"INITIAL\s+FEES?", 6: r"OTHER\s+FEES",
        7: r"(?:ESTIMATED\s+)?INITIAL\s+INVESTMENT", 8: r"RESTRICTIONS",
        19: r"FINANCIAL\s+PERFORMANCE", 20: r"OUTLETS", 21: r"FINANCIAL\s+STATEMENTS",
    }
    # output name -> (item number, max characters passed to the model)
    items = {"item3": (3, 8000), "item5": (5, 6000), "item6": (6, 12000), "item7": (7, 12000),
             "item19": (19, 14000), "item20": (20, 60000)}
    min_len, max_len = 400, 150000

    def starts(n):
        # between the number and the title: spaces, punctuation, or markup such as </u> or </td><td> from parsed PDFs
        pat = rf"(?i)\bITEM\s+{n}\b(?:[\s.:\-–—]|</?[a-z0-9]+>)*{titles[n]}"
        return [m.start() for m in re.finditer(pat, text)]

    def find_item(n, cap):
        nxt = starts(n + 1)
        spans = [(s, next((e for e in nxt if e > s), None)) for s in starts(n)]
        spans = [(s, e) for s, e in spans if e is not None and e - s <= max_len]
        for s, e in spans:
            if e - s >= min_len:
                return text[s:min(e, s + cap)]
        if spans:  # only short matches: the last one is the body (earlier ones are the table of contents)
            s, e = spans[-1]
            return text[s:e]
        return None

    def condense_tables(section):
        """Parsed PDFs carry tables as HTML. State-by-state tables run to hundreds of rows for large brands;
        keep each table's header rows and everything from its first Total row, so the totals always fit."""
        def shrink(m):
            rows = re.findall(r"<tr>.*?</tr>", m.group(0), flags=re.S)
            if len(rows) <= 14:
                return m.group(0)
            head = [r for r in rows[:3] if "<th" in r] or rows[:1]
            first_total = next((i for i, r in enumerate(rows) if re.search(r"total", r, re.I)), None)
            if first_total is None:
                kept, note = rows[len(head):len(head) + 6], "<tr><td>[further rows omitted]</td></tr>"
            else:
                kept, note = rows[first_total:], "<tr><td>[state rows omitted; totals follow]</td></tr>"
            return "<table>" + "".join(head) + note + "".join(kept) + "</table>"
        return re.sub(r"<table>.*?</table>", shrink, section, flags=re.S)

    if not text:
        return {}
    out = {}
    for name, (n, cap) in items.items():
        body = find_item(n, 10 * cap)
        if body is not None and "<table>" in body:
            body = condense_tables(body)
        out[name] = body[:cap] if body is not None else None
    return out


@dp.table(
    name="silver_fdd_items",
    comment="FDD Items located inside each filing (3 litigation, 5-6 fees, 7 initial investment, 19 financial performance, 20 outlets). Null = body not found. Streaming: each filing is processed once.",
)
@dp.expect("item20_found", "item20 IS NOT NULL")
@dp.expect("item7_found", "item7 IS NOT NULL")
def silver_fdd_items():
    docs = spark.readStream.table("silver_fdd_text")
    s = docs.withColumn("s", split_sections_udf("doc_text"))
    return s.select(
        "file_name", "source_format", F.length("doc_text").alias("doc_chars"),
        F.substring("doc_text", 1, 1500).alias("doc_head"),
        *[F.col("s")[k].alias(k) for k in ["item3", "item5", "item6", "item7", "item19", "item20"]],
    )
