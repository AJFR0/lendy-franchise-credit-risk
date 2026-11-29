"""Prepare raw public files for the landing volume.

Inputs (downloaded separately, never committed):
  --sba-dir : SBA 7(a) FOIA CSVs (https://data.sba.gov/dataset/7a-504-foia, public domain)
  --fdd-dir : FDD text filings from the public research dataset
              https://huggingface.co/datasets/yonathanarbel/Franchise_Disclosure_Documents
  --pdf-dir : optional, real FDD PDFs downloaded from public state registries (parsed by ai_parse_document)
Output (--out): loans/*.csv (franchise-coded rows only, borrower name and street removed),
              control/loans_control.csv (row count and dollar total per loan file, as a source would send),
              fdd/*.txt and fdd_pdf/*.pdf (copied as-is), fdd_manifest/*.csv, and a printed JSON summary.
Upload with: databricks fs cp -r <out> dbfs:/Volumes/lendy_catalog/main/landing --overwrite --profile lendy
"""
import argparse, csv, glob, json, os, shutil

DROP = {"BorrName", "BorrStreet"}  # borrower identity is not needed for portfolio risk
MANIFEST = "fdd_manifest.csv"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sba-dir", required=True); ap.add_argument("--fdd-dir", required=True)
    ap.add_argument("--manifest", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--pdf-dir"); ap.add_argument("--pdf-manifest")
    ap.add_argument("--hold-back", default="", help="comma-separated PDF file names kept out of the first drop (landed later to show a new arrival)")
    a = ap.parse_args()
    csv.field_size_limit(10**9)
    summary = {"loans": {}, "fdd_files": 0}
    os.makedirs(f"{a.out}/loans", exist_ok=True); os.makedirs(f"{a.out}/fdd", exist_ok=True)
    os.makedirs(f"{a.out}/fdd_manifest", exist_ok=True); os.makedirs(f"{a.out}/control", exist_ok=True)
    control = []
    for path in sorted(glob.glob(f"{a.sba_dir}/7a_*.csv")):
        name = os.path.basename(path); read = kept = 0; amount = 0.0
        with open(path, newline="", encoding="utf-8", errors="replace") as f, \
             open(f"{a.out}/loans/{name}", "w", newline="", encoding="utf-8") as g:
            r = csv.DictReader(f); cols = [c for c in r.fieldnames if c not in DROP]
            w = csv.DictWriter(g, fieldnames=cols, quoting=csv.QUOTE_ALL); w.writeheader()
            for row in r:
                read += 1
                if (row.get("FranchiseName") or "").strip():
                    kept += 1; w.writerow({c: row[c] for c in cols})
                    try:
                        amount += float(row["GrossApproval"])
                    except (TypeError, ValueError):
                        pass
        summary["loans"][name] = {"rows_read": read, "franchise_rows_landed": kept}
        control.append({"file_name": name, "expected_rows": kept, "expected_gross_approval": f"{amount:.2f}"})
    with open(f"{a.out}/control/loans_control.csv", "w", newline="") as g:
        w = csv.DictWriter(g, fieldnames=["file_name", "expected_rows", "expected_gross_approval"]); w.writeheader(); w.writerows(control)
    with open(a.manifest, newline="") as f:
        for row in csv.DictReader(f):
            shutil.copy(f"{a.fdd_dir}/{row['file_name']}", f"{a.out}/fdd/{row['file_name']}")
            summary["fdd_files"] += 1
    shutil.copy(a.manifest, f"{a.out}/fdd_manifest/{MANIFEST}")
    if a.pdf_dir and a.pdf_manifest:
        held = {h.strip() for h in a.hold_back.split(",") if h.strip()}
        os.makedirs(f"{a.out}/fdd_pdf", exist_ok=True); os.makedirs(f"{a.out}/held_back", exist_ok=True)
        rows = list(csv.DictReader(open(a.pdf_manifest, newline="")))
        first = [r for r in rows if r["file_name"] not in held]
        for r in rows:
            dest = "held_back" if r["file_name"] in held else "fdd_pdf"
            shutil.copy(f"{a.pdf_dir}/{r['file_name']}", f"{a.out}/{dest}/{r['file_name']}")
        for name, part in (("fdd_manifest/fdd_pdf_manifest.csv", first), ("held_back/fdd_pdf_manifest_new_arrival.csv", [r for r in rows if r["file_name"] in held])):
            with open(f"{a.out}/{name}", "w", newline="") as g:
                w = csv.DictWriter(g, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(part)
        summary["fdd_pdfs"] = {"landed": len(first), "held_back_for_new_arrival": len(rows) - len(first)}
    print(json.dumps(summary, indent=2))

if __name__ == "__main__":
    main()
