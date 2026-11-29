# Business results

Generated 2026-11-29 18:10 UTC by tools/generate_evidence.py from the live workspace.

The answers the Chief Risk Officer and Head of Credit care about, as query results from the gold tables.

## The franchise book (public SBA 7(a) franchise loans, FY2010-2026)
- Resolved loans (paid in full or charged off): **46859**; charged off: **4627** = **9.9%**; charged-off balance **$1043.2M**.
- Pending loans (approved, not yet disbursed): **3257**, **$2165.2M**; of these **214** loans / **$92.6M** are in the model's High risk band.

## Brands with the highest charge-off rate (30+ resolved loans)
| brand_name | resolved_loans | charged_off_loans | chargeoff_rate_pct | lost_musd | fdd_risk_tier |
|---|---|---|---|---|---|
| Experimac | 72 | 49 | 68.1 | 5.91 | High |
| Window Genie | 64 | 34 | 53.1 | 3.86 | No FDD on file |
| Dental Fix Rx | 50 | 26 | 52.0 | 3.03 | No FDD on file |
| Glass Doctor | 35 | 18 | 51.4 | 2.03 | No FDD on file |
| Embroidme | 31 | 15 | 48.4 | 1.96 | No FDD on file |
| Mr Appliance | 63 | 28 | 44.4 | 3.37 | No FDD on file |
| The Grounds Guys | 100 | 40 | 40.0 | 4.62 | No FDD on file |
| Orange Leaf Frozen Yogurt | 55 | 21 | 38.2 | 2.59 | No FDD on file |
| Burgerim | 71 | 27 | 38.0 | 7.17 | No FDD on file |
| Rainbow Restoration | 46 | 17 | 37.0 | 3.4 | No FDD on file |

## Does the FDD risk tier line up with how the brand's loans performed? (brands with a verified FDD)
| fdd_risk_tier | brands | resolved_loans | charged_off_loans | chargeoff_rate_pct |
|---|---|---|---|---|
| High | 8 | 501 | 114 | 22.8 |
| Medium | 5 | 485 | 16 | 3.3 |
| Low | 13 | 1449 | 95 | 6.6 |
The FDDs are mostly more recent than the loans, so this is an association on a small set of brands, not a forecast test.

## Charge-off rate by region and by approval year
| region | resolved | chargeoff_rate_pct |
|---|---|---|
| Midwest | 11732 | 8.8 |
| Northeast | 5755 | 10.1 |
| South | 18857 | 11.4 |
| Territories | 110 | 9.1 |
| West | 10405 | 8.2 |

| approval_fy | resolved | charged_off | chargeoff_rate_pct | lost_musd |
|---|---|---|---|---|
| 2010 | 2048 | 179 | 8.7 | 26.0 |
| 2011 | 2241 | 170 | 7.6 | 40.5 |
| 2012 | 2200 | 153 | 7.0 | 38.9 |
| 2013 | 2762 | 191 | 6.9 | 41.3 |
| 2014 | 4101 | 333 | 8.1 | 80.6 |
| 2015 | 5062 | 506 | 10.0 | 122.3 |
| 2016 | 4967 | 535 | 10.8 | 123.0 |
| 2017 | 4417 | 568 | 12.9 | 128.7 |
| 2018 | 4769 | 630 | 13.2 | 142.8 |
| 2019 | 4053 | 456 | 11.3 | 106.0 |
| 2020 | 2958 | 253 | 8.6 | 49.2 |
| 2021 | 3328 | 244 | 7.3 | 50.8 |
| 2022 | 1832 | 198 | 10.8 | 50.6 |
| 2023 | 1370 | 173 | 12.6 | 36.7 |

## Pending loans by risk band (the underwriting queue)
| risk_band | pending_loans | approved_musd | avg_default_probability_pct |
|---|---|---|---|
| High | 214 | 92.6 | 22.8 |
| Medium | 786 | 461.5 | 13.1 |
| Low | 2257 | 1611.1 | 6.1 |

