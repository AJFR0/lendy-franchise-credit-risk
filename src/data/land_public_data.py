"""Prepare raw public files for the landing volume.

Inputs (downloaded separately, never committed):
  --sba-dir : SBA 7(a) FOIA CSVs (https://data.sba.gov/dataset/7a-504-foia, public domain)
  --fdd-dir : FDD text filings from the public research dataset
              https://huggingface.co/datasets/yonathanarbel/Franchise_Disclosure_Documents
Output (--out): loans/*.csv (franchise-coded rows only, borrower name and street removed),
              fdd/*.txt (copied as-is), fdd_manifest/fdd_manifest.csv, and a printed JSON summary.
Upload with: databricks fs cp -r <out> dbfs:/Volumes/lendy_catalog/main/landing --overwrite --profile lendy
"""
import argparse, csv, glob, json, os, shutil

DROP = {"BorrName", "BorrStreet"}  # borrower identity is not needed for portfolio risk
MANIFEST = "fdd_manifest.csv"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sba-dir", required=True); ap.add_argument("--fdd-dir", required=True)
    ap.add_argument("--manifest", required=True); ap.add_argument("--out", required=True)
    a = ap.parse_args()
    csv.field_size_limit(10**9)
    summary = {"loans": {}, "fdd_files": 0}
    os.makedirs(f"{a.out}/loans", exist_ok=True); os.makedirs(f"{a.out}/fdd", exist_ok=True)
    os.makedirs(f"{a.out}/fdd_manifest", exist_ok=True)
    for path in sorted(glob.glob(f"{a.sba_dir}/7a_*.csv")):
        name = os.path.basename(path); read = kept = 0
        with open(path, newline="", encoding="utf-8", errors="replace") as f, \
             open(f"{a.out}/loans/{name}", "w", newline="", encoding="utf-8") as g:
            r = csv.DictReader(f); cols = [c for c in r.fieldnames if c not in DROP]
            w = csv.DictWriter(g, fieldnames=cols, quoting=csv.QUOTE_ALL); w.writeheader()
            for row in r:
                read += 1
                if (row.get("FranchiseName") or "").strip():
                    kept += 1; w.writerow({c: row[c] for c in cols})
        summary["loans"][name] = {"rows_read": read, "franchise_rows_landed": kept}
    with open(a.manifest, newline="") as f:
        for row in csv.DictReader(f):
            shutil.copy(f"{a.fdd_dir}/{row['file_name']}", f"{a.out}/fdd/{row['file_name']}")
            summary["fdd_files"] += 1
    shutil.copy(a.manifest, f"{a.out}/fdd_manifest/{MANIFEST}")
    print(json.dumps(summary, indent=2))

if __name__ == "__main__":
    main()
