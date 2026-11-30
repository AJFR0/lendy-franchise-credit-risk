# Business results

Generated 2026-11-30 01:50 UTC by tools/generate_evidence.py from the live workspace.

The answers the Chief Risk Officer and Head of Credit care about, as query results from the gold tables.

## The franchise book (public SBA 7(a) franchise loans, FY2010-2026)
- Resolved loans (paid in full or charged off): **46859**; charged off: **4627** = **9.9%**; charged-off balance **$1043.2M**.
- Pending loans (approved, not yet disbursed): **3257**, **$2165.2M**; of these **320** loans / **$146.3M** are in the model's High risk band.

## Brands with the highest charge-off rate (30+ resolved loans), with what their FDD says
| brand_name | resolved | charged_off | rate_pct | lost_musd | fdd_risk_tier | fdd_outlet_exit_pct |
|---|---|---|---|---|---|---|
| Experimac | 72 | 49 | 68.1 | 5.9 | High | 29.4 |
| Window Genie | 64 | 34 | 53.1 | 3.9 | High | 10.4 |
| Dental Fix Rx | 50 | 26 | 52.0 | 3.0 | No FDD on file |  |
| Glass Doctor | 35 | 18 | 51.4 | 2.0 | High | 5.8 |
| EmbroidMe | 31 | 15 | 48.4 | 2.0 | High | 10.3 |
| Mr. Appliance | 63 | 28 | 44.4 | 3.4 | Medium | 7.4 |
| The Grounds Guys | 103 | 42 | 40.8 | 4.7 | High | 12.4 |
| Orange Leaf Frozen Yogurt | 55 | 21 | 38.2 | 2.6 | No FDD on file |  |
| Burgerim | 71 | 27 | 38.0 | 7.2 | No FDD on file |  |
| Five Star Painting | 32 | 11 | 34.4 | 1.2 | Medium | 4.3 |
| College Hunks Hauling Junk | 44 | 15 | 34.1 | 2.5 | High | 15.6 |
| 360 Painting | 42 | 14 | 33.3 | 1.6 | High | 27.7 |

## Does the FDD risk tier line up with how the brand's loans performed?
| fdd_risk_tier | brands | resolved_loans | charged_off | chargeoff_rate_pct | pending_loans |
|---|---|---|---|---|---|
| High | 27 | 1572 | 411 | 26.1 | 114 |
| Medium | 53 | 8323 | 545 | 6.5 | 562 |
| Low | 46 | 3579 | 197 | 5.5 | 477 |
The filings are mostly newer than the resolved loans, so this is an association across brands, not a forecast test.

## Pending loans by FDD risk tier (forward-looking exposure)
| fdd_risk_tier | pending_loans | approved_musd | also_high_model_band |
|---|---|---|---|
| High | 114 | 42.8 | 11 |
| Medium | 562 | 490.0 | 48 |
| Low | 477 | 186.2 | 31 |
| No FDD on file | 2104 | 1446.1 | 230 |

## Pending loans by model risk band (the underwriting queue)
| risk_band | pending_loans | approved_musd | avg_default_probability_pct |
|---|---|---|---|
| High | 320 | 146.3 | 22.4 |
| Medium | 897 | 530.2 | 13.4 |
| Low | 2040 | 1488.6 | 6.4 |

## Charge-off rate by region
| region | resolved | chargeoff_rate_pct |
|---|---|---|
| Midwest | 11732 | 8.8 |
| Northeast | 5755 | 10.1 |
| South | 18857 | 11.4 |
| Territories | 110 | 9.1 |
| West | 10405 | 8.2 |

