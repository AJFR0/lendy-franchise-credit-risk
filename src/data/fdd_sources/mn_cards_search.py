#!/usr/bin/env python3
"""Search Minnesota CARDS franchise registrations (public GET form) and list FDD PDF candidates.

Usage: python3 -I mn_cards_search.py "Brand Name" [year] > out.json
Sequential, single request per call, polite UA. Does not download.
"""
import html, json, re, sys, time, urllib.parse, urllib.request

BASE = "https://cards.web.commerce.state.mn.us/franchise-registrations"
UA = "Mozilla/5.0 (compatible; fdd-research-script/1.0)"

def search(brand, year=""):
    params = {"doSearch": "true", "documentTitle": "", "franchisor": "", "franchiseName": brand,
              "year": year, "fileNumber": "", "content": ""}
    url = BASE + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        status = r.status
        body = r.read().decode("utf-8", "ignore")
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", body, re.S):
        m = re.search(r'<a href="(/documents/[^"]+/download[^"]*)"\s+title="([^"]*)"', tr)
        if not m:
            continue
        cells = [html.unescape(re.sub(r"<[^>]+>", " ", c)).split() for c in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        cells = [" ".join(c) for c in cells]
        rows.append({"href": html.unescape(m.group(1)), "title": m.group(2), "cells": cells})
    more = "Load more" in body or "load more" in body.lower()
    return status, rows, more, url

if __name__ == "__main__":
    brand = sys.argv[1]
    year = sys.argv[2] if len(sys.argv) > 2 else ""
    status, rows, more, url = search(brand, year)
    print(json.dumps({"query_url": url, "status": status, "load_more": more, "rows": rows}, indent=1))
