"""Small helpers that call the live workspace through the Databricks CLI (no tokens handled here)."""
import json, os, subprocess, time

CLI = os.environ.get("DATABRICKS_CLI", "databricks")
PROFILE = os.environ.get("DATABRICKS_PROFILE", "lendy")
WAREHOUSE = os.environ.get("LENDY_WAREHOUSE_ID", "efe967d0aa70bc81")


def cli(*args, check=True):
    p = subprocess.run([CLI, *args, "--profile", PROFILE, "-o", "json"], capture_output=True, text=True)
    if p.returncode != 0:
        if check:
            raise RuntimeError(p.stderr.strip()[:500])
        return None
    return json.loads(p.stdout) if p.stdout.strip() else None


def sql(statement):
    """Run SQL on the warehouse; return (columns, rows)."""
    body = {"warehouse_id": WAREHOUSE, "statement": statement, "wait_timeout": "50s"}
    r = cli("api", "post", "/api/2.0/sql/statements", "--json", json.dumps(body))
    while r["status"]["state"] in ("PENDING", "RUNNING"):
        time.sleep(3)
        r = cli("api", "get", f"/api/2.0/sql/statements/{r['statement_id']}")
    if r["status"]["state"] != "SUCCEEDED":
        raise RuntimeError(r["status"].get("error", {}).get("message", r["status"]["state"])[:500])
    cols = [c["name"] for c in r["manifest"]["schema"]["columns"]]
    return cols, r.get("result", {}).get("data_array") or []


def md_table(cols, rows, limit=None):
    rows = rows[:limit] if limit else rows
    out = ["| " + " | ".join(cols) + " |", "|" + "---|" * len(cols)]
    out += ["| " + " | ".join("" if v is None else str(v).replace("|", "/").replace("\n", " ") for v in r) + " |" for r in rows]
    return "\n".join(out)


def genie_ask(space_id, question):
    """Ask the Genie Agent; return (status, generated_sql, columns, rows, text)."""
    m = cli("genie", "start-conversation", space_id, question)
    conv, mid = m["conversation_id"], m.get("message_id") or m.get("id")
    while m.get("status") not in ("COMPLETED", "FAILED", "CANCELLED"):
        time.sleep(4)
        m = cli("genie", "get-message", space_id, conv, mid)
    gsql = text = None; cols, rows = [], []
    for a in m.get("attachments") or []:
        if a.get("text"):
            text = a["text"].get("content")
        if a.get("query"):
            gsql = a["query"].get("query")
            r = cli("genie", "get-message-attachment-query-result", space_id, conv, mid, a["attachment_id"], check=False)
            sr = (r or {}).get("statement_response") or {}
            cols = [c["name"] for c in sr.get("manifest", {}).get("schema", {}).get("columns", [])]
            rows = sr.get("result", {}).get("data_array") or []
    return m.get("status"), gsql, cols, rows, text
