"""Build the Genie Agent definition (src/genie/space.json) from src/genie/questions.json.
IDs are derived from the text so the file is reproducible. Create with:
  databricks genie create-space <warehouse_id> "$(cat src/genie/space.json)" --title "Lendy franchise credit risk" --profile lendy
Update an existing agent with:
  databricks genie update-space <space_id> --serialized-space "$(cat src/genie/space.json)" --profile lendy
"""
import hashlib, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "src", "genie")
T = "lendy_catalog.main."


def hid(prefix, text):
    return hashlib.md5(f"{prefix}:{text}".encode()).hexdigest()


def cols(*specs):
    return sorted([dict(column_name=n, **kw) for n, kw in specs], key=lambda c: c["column_name"])


questions = json.load(open(os.path.join(SRC, "questions.json")))
instructions = [
    "Purpose: answer questions from the Chief Risk Officer and the Head of Credit about Lendy's franchise loan book, the default model and franchise brand risk. Data is public SBA 7(a) franchise loans and facts extracted from Franchise Disclosure Documents (FDDs).",
    "Charge-off rate = charged-off loans / resolved loans, where resolved = paid in full (PIF) or charged off (CHGOFF). In gold_loan_scores use SUM(charged_off) / COUNT(charged_off) and filter charged_off IS NOT NULL. Never divide by all loans.",
    "Pending loans = loan_status 'COMMIT' (approved, not yet disbursed). These are the underwriting queue. Open loans with withheld status are 'EXEMPT'.",
    "Risk band (High, Medium, Low) comes from the default model's default_probability. FDD risk tier (High, Medium, Low, 'No FDD on file') comes from the brand's disclosure document. They are different things; say which one you used.",
    "For brand-level questions use gold_franchise_risk_profile (one row per brand). For loan-level questions use gold_loan_scores (one row per loan). For totals by year, region or industry use gold_portfolio_summary.",
    "Decisions made by credit officers on pending loans are in gold_underwriting_decisions (one row per pending loan; decision = PENDING_REVIEW until someone decides). Use it for questions about what has been approved, declined or restructured.",
    "Data completeness questions (did the load reconcile, were files complete) are answered from gold_load_reconciliation: status RECONCILED or BREAK per loan file.",
    "Outlet exit rate (outlet_exit_rate in gold_franchise_risk_profile) = franchised outlets that were terminated, not renewed, reacquired or ceased operating in the latest year of the brand's disclosure document, divided by outlets at the start of that year.",
    "Amounts are US dollars. Rates are fractions between 0 and 1; show them as percentages in the answer text.",
    "Model performance may only be judged on data_split = 'test'. Do not describe charge-off rates on training rows as model accuracy.",
    "Do not give lending advice on an individual loan beyond the stored reasons (reason_1 to reason_3 and fdd_risk_reasons). If asked for borrower identity, say it is not held in this dataset.",
]
space = {
    "version": 2,
    "config": {"sample_questions": sorted(
        [{"id": hid("sample", q["q"]), "question": [q["q"]]} for q in questions[:5]], key=lambda x: x["id"])},
    "data_sources": {"tables": sorted([
        {"identifier": T + "gold_franchise_risk_profile", "column_configs": cols(
            ("brand_name", dict(enable_entity_matching=True, synonyms=["franchise", "franchisor", "brand"])),
            ("chargeoff_rate", dict(description=["Charged-off loans divided by resolved loans for the brand"], synonyms=["default rate", "loss rate"])),
            ("fdd_risk_tier", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("outlet_exit_rate", dict(description=["Share of franchised outlets that were terminated, not renewed, reacquired or ceased operating in the FDD's latest year"], synonyms=["outlet turnover", "closure rate"])),
            ("extract_model", dict(exclude=True)), ("prompt_version", dict(exclude=True)), ("fdd_file_name", dict(exclude=True)))},
        {"identifier": T + "gold_loan_scores", "column_configs": cols(
            ("brand_name", dict(enable_entity_matching=True, synonyms=["franchise", "brand"])),
            ("risk_band", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("loan_status", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("region", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("data_split", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("default_probability", dict(synonyms=["PD", "score", "probability of default"])),
            ("loan_id", dict(exclude=True)))},
        {"identifier": T + "gold_portfolio_summary"},
        {"identifier": T + "gold_underwriting_decisions", "column_configs": cols(
            ("decision", dict(enable_format_assistance=True, enable_entity_matching=True, description=["PENDING_REVIEW, APPROVED_TO_FUND, DECLINED or RESTRUCTURE, recorded by a credit officer in the underwriting queue"])),
            ("risk_band", dict(enable_format_assistance=True, enable_entity_matching=True)),
            ("loan_id", dict(exclude=True)))},
        {"identifier": T + "gold_load_reconciliation"},
    ], key=lambda t: t["identifier"])},
    "instructions": {
        "text_instructions": [{"id": hid("text", "instructions"), "content": instructions}],
        "example_question_sqls": sorted(
            [{"id": hid("example", q["q"]), "question": [q["q"]], "sql": [q["sql"]]} for q in questions[:4]],
            key=lambda x: x["id"]),
        "join_specs": [{
            "id": hid("join", "scores-profile"),
            "left": {"identifier": T + "gold_loan_scores", "alias": "gold_loan_scores"},
            "right": {"identifier": T + "gold_franchise_risk_profile", "alias": "gold_franchise_risk_profile"},
            "sql": ["`gold_loan_scores`.`brand_name` = `gold_franchise_risk_profile`.`brand_name`",
                    "--rt=FROM_RELATIONSHIP_TYPE_MANY_TO_ONE--"]}],
    },
    "benchmarks": {"questions": sorted(
        [{"id": hid("bench", q["q"]), "question": [q["q"]], "answer": [{"format": "SQL", "content": [q["sql"]]}]}
         for q in questions], key=lambda x: x["id"])},
}
json.dump(space, open(os.path.join(SRC, "space.json"), "w"), indent=1)
print("wrote space.json:", len(questions), "benchmarks")
