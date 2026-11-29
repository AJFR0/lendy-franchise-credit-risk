"""Download one main FDD PDF per brand from Minnesota CARDS, slowly, from links already discovered.
Stops at the first non-200 response (no retries, no workarounds).
Usage: mn_download.py <discovery.json> <out_dir> [sources.csv]. Files already present are verified, not downloaded again.
"""
import csv, json, os, re, subprocess, sys, time

BASE = "https://cards.web.commerce.state.mn.us"
PAUSE = 20
PREFER = {"The UPS Store": "TRADITIONAL)", "Rainbow": "RAINBOW"}
disc, out = sys.argv[1], sys.argv[2]
d = json.load(open(disc))


def mb(t):
    m = re.search(r"\(([\d.]+)(KB|MB)\)", t)
    return 0 if not m else float(m.group(1)) / (1024 if m.group(2) == "KB" else 1)


def is_clean(c):
    t, note = c[3].lower(), c[6].lower()
    if "marked" in t or "marked" in note or "advert" in t or "form" in t or "order" in t:
        return False
    return "clean" in t or "clean" in note or note.strip() == "fdd"


by = {}
for k, v in d.items():
    brand, year = k.split("|")
    for r in v.get("rows", []):
        c = r["cells"]; size = mb(r["title"])
        if not (1.5 <= size <= 60):
            continue
        if brand in PREFER and PREFER[brand] not in c[2]:
            continue
        by.setdefault(brand, []).append(dict(year=int(year), size=size, clean=is_clean(c), other=c[3] == "Other" and not c[6],
                                             franchisor=c[1], name=c[2], doc=c[0], href=r["href"]))
picks = []
for brand, rows in by.items():
    clean = sorted([r for r in rows if r["clean"]], key=lambda r: (r["year"], r["size"]))
    other = sorted([r for r in rows if r["other"]], key=lambda r: (r["year"], r["size"]))
    if clean:
        picks.append((brand, clean[-1]))
    elif other:
        picks.append((brand, other[-1]))
os.makedirs(out, exist_ok=True)
man_path = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "fdd_pdf_manifest.csv")
rows_out = []
for i, (brand, r) in enumerate(picks):
    safe = re.sub(r"[^A-Za-z0-9]+", "_", brand).strip("_")
    fn = f"{safe}_{r['year']}.pdf"; dest = os.path.join(out, fn)
    if not os.path.exists(dest):
        if i:
            time.sleep(PAUSE)
        p = subprocess.run(["curl", "-s", "-L", "-A", "Mozilla/5.0 (compatible; fdd-research-script/1.0)", "-o", dest, "-g", "-w", "%{http_code}", BASE + r["href"].replace("{", "%7B").replace("}", "%7D")],
                           capture_output=True, text=True)
        code = p.stdout.strip()
        if code != "200":
            os.path.exists(dest) and os.remove(dest)
            print(f"STOP: HTTP {code} for {brand}; not retrying", flush=True); break
    kind = subprocess.run(["file", "-b", dest], capture_output=True, text=True).stdout
    pages = re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", dest], capture_output=True, text=True).stdout or "")
    cover = subprocess.run(["pdftotext", "-l", "4", dest, "-"], capture_output=True, text=True).stdout
    ok = kind.startswith("PDF") and pages and "DISCLOSURE DOCUMENT" in cover.upper()
    marked = "MARKED" in cover.upper()[:3000] or "REDLINE" in cover.upper()[:3000]
    print(f"{'OK ' if ok else 'BAD'} {fn} pages={pages.group(1) if pages else '?'} {os.path.getsize(dest)/1e6:.1f}MB marked_hint={marked} | {r['franchisor']} | {r['doc']}", flush=True)
    if not ok:
        os.remove(dest); continue
    rows_out.append(dict(file_name=fn, brand=brand, franchisor_name_on_cover=r["franchisor"], filing_year=r["year"], pages=pages.group(1),
                         size_mb=f"{os.path.getsize(dest)/1e6:.1f}", source_site="Minnesota CARDS", source_url=BASE + r["href"]))
with open(man_path, "w", newline="") as g:
    w = csv.DictWriter(g, fieldnames=["file_name", "brand", "franchisor_name_on_cover", "filing_year", "pages", "size_mb", "source_site", "source_url"])
    w.writeheader(); w.writerows(rows_out)
print("done:", len(rows_out), "files")
