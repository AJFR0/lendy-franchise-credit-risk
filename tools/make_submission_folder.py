"""Build submission/ : the folder selected in the FE Bar form.

The AI scorer reads at most 30 files, 9,000 characters per file and 90,000 characters in total, text only.
This copies files from the last commit in priority order (outcome and evidence first, then source) and stops
before any limit is exceeded, so nothing the scorer sees is cut off mid-file.
"""
import os, shutil, subprocess

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "submission")
MAX_FILES, MAX_FILE, MAX_TOTAL = 30, 9000, 90000
PRIORITY = [
    "README.md", "evidence/HEADLINES.md", "evidence/03_business_results.md", "evidence/05_ai_evaluation.md",
    "evidence/04_ai_output.md", "evidence/02_data_quality.md", "evidence/01_pipeline_run.md", "evidence/06_governance.md",
    "evidence/07_lakebase.md", "evidence/08_genie.md", "evidence/09_orchestration.md", "evidence/10_app.md",
    "evidence/00_data_inventory.md", "DECISIONS.md", "EVAL_PROTOCOL.md", "BUILD_LOG.md",
    "src/pipeline/03_fdd_parse.sql", "src/pipeline/04a_fdd_extract.sql", "resources/lendy.job.yml",
    "src/pipeline/06_reconciliation.sql", "resources/lendy.pipeline.yml", "src/pipeline/01_bronze.sql",
    "src/ai/train_and_score.py", "src/pipeline/04b_franchise_registry.sql", "src/governance/governance.sql",
    "src/ai/evaluate_extraction.py", "src/serve/sync_underwriting_queue.py", "src/pipeline/02_silver_loans.sql",
    "src/pipeline/05_gold.sql", "src/pipeline/03b_fdd_items.py",
]

committed = set(subprocess.run(["git", "ls-files"], cwd=ROOT, capture_output=True, text=True).stdout.split("\n"))
shutil.rmtree(OUT, ignore_errors=True)
total = n = 0
for rel in PRIORITY:
    if rel not in committed:
        print(f"skip (not committed): {rel}"); continue
    text = subprocess.run(["git", "show", f"HEAD:{rel}"], cwd=ROOT, capture_output=True, text=True).stdout
    if len(text) > MAX_FILE or total + len(text) > MAX_TOTAL or n >= MAX_FILES:
        print(f"skip (limit): {rel} ({len(text)} chars)"); continue
    dest = os.path.join(OUT, rel); os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "w").write(text); total += len(text); n += 1
print(f"submission/: {n} files, {total} characters (limits {MAX_FILES} files, {MAX_TOTAL} characters)")
