# National PEO master list (brand level)

Built 2026-12-05 by `build_master.py` from `raw/` inputs. Nothing sent, deployed, or committed. Organization-level data only.

## Files

- `peo-master.csv`: one row per PEO brand (976 rows).
- `peo-excluded.csv`: 51 registry/directory rows dropped as parse artifacts (page boilerplate, street addresses, truncated fragments); logged, not silently dropped.
- `build_master.py`: the reproducible build.

## Method

1. Load five inputs: Top-36 (`top-peos.csv`), NAPEO directory (205), ESAC (40), IRS CPEO (122 legal entities), 13 state registries (3,643 rows).
2. Normalize each name: lowercase, strip punctuation, drop LLC/Inc/Corp/LP/Ltd/"the", cut at d/b/a, then strip trailing roman numerals, numbers (1A, 2B), trailing safe state codes ("FL", "GA"), and "of <state>".
3. Brand assignment: a hand-curated alias map (ADP TotalSource, Insperity/Administaff, TriNet, Paychex+Oasis, Justworks, Vensure+Emplicity, ExtensisHR, Engage/S2 HR/Fusion, G&A, CoAdvantage/PrimePay, Sequoia One, AlphaStaff, Questco, Helpside+High Road, BBSI, Rippling, Deel, DecisionHR, Abel HR, Resourcing Edge/OneDigital/AdaptiveHR, GMS, Landrum, LBMC, Nextep, FrankCrum, PrestigePEO/Pathgoal/Stafflink, SWBC, Spirit HR, Alcott, Gusto, Niural) is checked first. Otherwise a generic key (normalized, spaces removed, trailing hr/peo/human/resources/group/holdings/companies stripped when 4+ chars remain) clusters the rest.
4. Website registrable domain is a strong key: any two keys sharing a domain are merged (e.g. S2 HR entities on engagepeo.com; OnePoint HRO and HR Resourcing on onepointhro.com). BAD_DOMAINS (napeo.org, esac.org) are ignored.
5. Per brand: HQ priority is Top-36, then IRS address, then registry majority, then ESAC, then NAPEO. NAPEO `hq_state` values AL/AK are ignored because they are an artifact (36 AL, 23 AK, mostly the first-alphabetical state served). `states_licensed` = registry states where any entity appears; `states_served` = union of Top-36/NAPEO/ESAC (ALL = nationwide). `wse_estimate` is parsed from published WSE text only (Top-36); nothing invented.
6. Tier: A = in Top-36, or curated large brand, or NAPEO/ESAC/CPEO with 10+ states (served or licensed); B = NAPEO/ESAC/CPEO otherwise; C = registry-only.
7. Confidence: high = Top-36, or 2+ independent source types (Top-36, NAPEO, ESAC, IRS, a state registry); medium = exactly one of NAPEO/ESAC/IRS and no registry hit; low = registry-only (flags: stale CT 2023 / OK 2019 / SC 2022 lists, FL de minimis DM/DS/DL codes, FL group-member-only licenses, MO partial list, health/hospitality names that look like non-PEO group members, TX licenses all past expiry).

## Counts

- Unique brands: **976** (from 4020 usable source rows; 51 rows excluded as artifacts).

- By tier: A 138, B 100, C 738.
- By confidence: high 172, medium 66, low 738.

- Brands with at least one non-registry source (Top-36, NAPEO, ESAC, or IRS): 238. Brands appearing in at least one state registry: 904.

- Source flags: Top-36 35, NAPEO 202, ESAC 40, IRS CPEO 56 brands.


### Comparison with NAPEO's ~502

NAPEO counts 502 PEOs nationally (2026 Footprint; a PEO needs a current public web presence offering PEO/co-employment). This list has 976 brands (1.9x). Directory/IRS/Top-36 backed brands (tiers A+B) number 238, well below 502 because NAPEO lists only 205 members, ESAC 40 accredited, and CPEO 122 legal entities; the other ~260 NAPEO-counted PEOs are non-members found only through state licensing. Tier C holds 738 registry-only brands. Of those, 230 are licensed in 2+ state lists (194 with no flag at all), which are the most likely real, active PEOs; 221 carry a stale-list, de-minimis, group-member, non-PEO-name, or expired-license flag and should be verified before outreach. The remainder are single-state registry hits, many being numbered or affiliated entities not tied to a parent. Net: the realistic real-PEO count sits between A+B (238) and the full 976; the 2+-state tier C subset plus A+B (468) is the closest defensible match to NAPEO's 502, and the residual gap is mostly small single-state PEOs without a web presence (excluded by NAPEO's definition) plus unlisted-state PEOs missing from our inputs.

## Top 50 by size signal

Ranked by published WSE estimate (only Top-36 publishes any), then Top-36 membership, then number of legal entities. Brands without a published WSE count (e.g. Paychex, Justworks, Rippling) are therefore ranked below those with one; this is a published-data ranking, not a market-share claim.

| # | Brand | WSE est. | Entities | HQ | Tier | Size signal |
|---|---|---|---|---|---|---|
| 1 | ADP TotalSource | 771,000 | 29 | Miami, FL | A | ~771K avg paid WSEs in ADP PEO segment, Q1 FY2027; PEO revenue $1,808.1M/qtr |
| 2 | Vensure Employer Solutions | 526,000 | 7 | Mesa, AZ | A | ~526K WSEs (third-party, confirm); 100+ acquired brands; ~8,500 WSEs; ~300 clients |
| 3 | Insperity | 307,000 | 9 | Kingwood (Houston), TX | A | ~307K avg paid WSEs Q3 2026; revenue $1,651M/qtr; ~90 offices |
| 4 | TriNet | 295,000 | 23 | Dublin, CA | A | ~295K WSEs Q3 2026; revenue $1,175M/qtr |
| 5 | BBSI (Barrett Business Services) | 138,218 | 6 | Vancouver, WA | A | 138,218 avg WSEs (2025); 8,200+ clients |
| 6 | G&A Partners | 130,000 | 10 | Houston, TX | A | ~130K WSEs |
| 7 | CoAdvantage | 110,000 | 17 | Tampa, FL | A | ~110K WSEs |
| 8 | FrankCrum | 90,000 | 26 | Clearwater, FL | A | 90K+ WSEs; 4,800+ clients |
| 9 | Group Management Services (GMS) | 50,000 | 4 | OH | A | 50K+ WSEs (company statement May 2025) |
| 10 | ProService Hawaii | 50,000 | 1 | HI | A | 50K+ WSEs in Hawaii |
| 11 | DecisionHR | 30,000 | 23 | St Petersburg, FL | A | 30K+ WSEs (Dec 2021) |
| 12 | Resourcing Edge (OneDigital) | 20,000 | 11 | Houston, TX | A | ~20K WSEs (OneDigital PEO arm ~62K+) |
| 13 | Paychex PEO (incl. Oasis) |  | 56 | Rochester, NY | A | PEO+Insurance revenue $367.6M/qtr (Aug 2026); WSEs not disclosed |
| 14 | AlphaStaff |  | 21 | Fort Lauderdale, FL | A | Not stated |
| 15 | Engage PEO (S2 HR) |  | 17 | Atlanta, GA | A | Not stated |
| 16 | Landrum HR |  | 14 | Pensacola, FL | A | Not stated |
| 17 | PrestigePEO |  | 12 | Long Island, NY | A | Not stated |
| 18 | ExtensisHR |  | 9 | Horsham, PA | A | Not stated |
| 19 | Nextep |  | 8 | OK | A | Not stated |
| 20 | Helpside (incl. High Road PEO) |  | 7 | Lindon, UT | A | 800+ clients |
| 21 | Rippling PEO |  | 7 | San Francisco, CA | A | Not stated |
| 22 | Justworks |  | 6 | New York, NY | A | No PEO-only count published |
| 23 | Abel HR |  | 5 | NJ | A | Not stated |
| 24 | Questco |  | 4 | The Woodlands, TX | A | Not stated |
| 25 | Stratus HR |  | 4 | UT | A | Not stated |
| 26 | Spirit HR |  | 3 | OK | A | Not stated |
| 27 | Sequoia One |  | 2 | Tempe, AZ | A | Not stated |
| 28 | Avitus Group |  | 2 | Billings, MT | A | Not stated |
| 29 | Deel PEO |  | 2 | San Francisco, CA | A | Not stated; $125 PEPM starting rate |
| 30 | XcelHR |  | 1 | Rockville, MD | A | Not stated |
| 31 | The Employer Group |  | 1 | Verona, WI | A | Not stated |
| 32 | Comploy |  | 1 | CO | A | Not disclosed |
| 33 | Infiniti HR |  | 1 | MD | A | Not stated |
| 34 | Amplify PEO |  | 1 | Chicago area, IL | A | Not stated |
| 35 | SouthEast Personnel Leasing (SPLI) |  | 1 |  | A | Not stated |
| 36 | Regis HR Group |  | 24 | Miami, FL | A |  |
| 37 | SWBC PEO |  | 16 | Bulverde, TX | A |  |
| 38 | Worksite |  | 16 | North Port, FL | C |  |
| 39 | Progressive Employer Management Company |  | 11 | Bradenton, FL | C |  |
| 40 | Invo PEO |  | 10 | Oak Ridge, TN | C |  |
| 41 | Certipay PEO Solutions |  | 9 | Chandler, AZ | A |  |
| 42 | Employer Flexible |  | 9 | Houston, TX | A |  |
| 43 | Howard Leasing |  | 7 | Bradenton, FL | C |  |
| 44 | Peoplease Group |  | 6 | Orlando, FL | A |  |
| 45 | Vested HR Solutions |  | 6 | Palm Harbor, FL | A |  |
| 46 | Selective HR Solutions |  | 6 |  | C |  |
| 47 | People |  | 5 | Palm Beach Gardens, FL | A |  |
| 48 | Accurate Employer Solutions |  | 5 | Tampa, FL | A |  |
| 49 | Quadrant PHR |  | 5 | St Petersburg, FL | A |  |
| 50 | Emergent |  | 5 | The Woodlands, TX | A |  |

## Texas list (TDLR active licenses, plus brands licensed in TX elsewhere)

Brands with at least one TX TDLR license (regular or limited). "Past expiry" = every TX license shows an expiry date before 2026-12-05 even though the file lists active licenses (confirm). HQ is the license business address state.

| Brand | TX licenses | Limited | HQ | Tier | Conf | Flag |
|---|---|---|---|---|---|---|
| Abel HR | 2 | 0 | NJ | A | high |  |
| Accurate Employer Solutions | 1 | 0 | FL | A | high |  |
| Adams Keegan | 2 | 0 | TN | A | high |  |
| ADP TotalSource | 19 | 0 | FL | A | high |  |
| Affinity HR | 1 | 0 | UT | A | high |  |
| Alabama Staff | 1 | 0 | AL | A | high |  |
| Alcott HR | 1 | 0 | NY | A | high |  |
| Allstaff Payroll | 1 | 1 | FL | A | high |  |
| AlphaStaff | 3 | 0 | FL | A | high |  |
| American One Source | 1 | 0 | TX | A | high |  |
| Amplify HR Management | 1 | 0 | IL | A | high |  |
| Arkenstone Systems | 1 | 1 | CA | A | high |  |
| Aspen HR PEO | 1 | 0 | MA | A | high |  |
| Avalon HR | 2 | 0 | FL | A | high |  |
| Avitus Group | 1 | 0 | MT | A | high |  |
| Axcet HR Solutions | 1 | 0 | KS | A | high |  |
| BBSI (Barrett Business Services) | 1 | 0 | WA | A | high |  |
| Bearing Tree | 1 | 1 | IL | A | high |  |
| CalmHR | 1 | 1 | MD | A | high | past expiry |
| Choice Employer Solutions | 1 | 0 | FL | A | high |  |
| Clear Employer Services | 2 | 2 | PA | A | high |  |
| CoAdvantage | 6 | 0 | FL | A | high |  |
| Congruity HR | 1 | 0 | NC | A | high | past expiry |
| Current HR | 1 | 1 | KY | A | high |  |
| DecisionHR | 4 | 0 | FL | A | high |  |
| Deel PEO | 1 | 0 | CA | A | high |  |
| E3 HR | 1 | 0 | NJ | A | high |  |
| Emergent | 5 | 0 | TX | A | high |  |
| Emplova | 1 | 1 | NY | A | high | past expiry |
| Employee Management Services | 1 | 0 | OH | A | high |  |
| Employer Flexible | 5 | 0 | TX | A | high |  |
| Employers Resource Management | 1 | 0 | AZ | A | high |  |
| EmPowerHR | 1 | 0 | AZ | A | high |  |
| Engage PEO (S2 HR) | 6 | 1 | GA | A | high |  |
| ESI (eEmployers Solutions, Inc.) | 1 | 0 | TX | A | high |  |
| ExtensisHR | 5 | 0 | PA | A | high |  |
| FrankCrum | 3 | 0 | FL | A | high |  |
| FullStack PEO | 1 | 1 | IN | A | high | past expiry |
| G&A Partners | 8 | 0 | TX | A | high |  |
| Genesis HR Solutions | 1 | 0 | MA | A | high |  |
| Group Management Services (GMS) | 2 | 0 | OH | A | high |  |
| Gusto PEO | 2 | 0 | CA | A | high |  |
| Helpside (incl. High Road PEO) | 1 | 0 | UT | A | high |  |
| HR Plus | 1 | 1 | KY | A | high |  |
| Infiniti HR | 1 | 1 | MD | A | high | past expiry |
| Insperity | 3 | 0 | TX | A | high |  |
| InTANDEM Human Resources | 1 | 1 | CO | A | high | past expiry |
| Justworks | 4 | 0 | NY | A | high |  |
| Key HR | 1 | 0 | FL | A | high |  |
| Kruse PEO | 1 | 1 | OK | A | high |  |
| Landrum HR | 2 | 0 | FL | A | high |  |
| LaunchPoint | 1 | 0 | VA | A | high |  |
| Legacy Employer Solutions | 1 | 0 | AZ | A | high |  |
| Lever1 | 1 | 0 | KS | A | high | past expiry |
| Lightsource HR | 1 | 0 | AZ | A | high |  |
| LL Roberts Group | 1 | 0 | TX | A | high |  |
| Lone Star PEO | 1 | 0 | TX | A | high |  |
| Nextep | 7 | 0 | OK | A | high |  |
| Niural | 1 | 0 | TX | A | high |  |
| OneSource Employee Management | 1 | 1 | OH | A | high |  |
| Optimum HR | 1 | 0 | CA | A | high |  |
| Paychex PEO (incl. Oasis) | 32 | 0 | NY | A | high |  |
| Payrolling Partners | 1 | 0 | NJ | A | high |  |
| Peoplease Group | 3 | 0 | FL | A | high |  |
| PrestigePEO | 5 | 1 | NY | A | high |  |
| Propel PEO | 1 | 0 | SC | A | high |  |
| Quality Business Solutions | 1 | 1 | AZ | A | high |  |
| Questco | 1 | 0 | TX | A | high |  |
| RealTime PEO | 2 | 0 | FL | A | high |  |
| Regis HR Group | 10 | 9 | FL | A | high |  |
| Resource Management | 1 | 1 | AZ | A | high |  |
| Resourcing Edge (OneDigital) | 5 | 0 | TX | A | high |  |
| Rippling PEO | 3 | 0 | CA | A | high |  |
| Samuel Hale | 1 | 0 | CA | A | high |  |
| Sequoia One | 1 | 0 | AZ | A | high |  |
| Simploy | 1 | 1 | MO | A | high |  |
| Solid Business Solutions | 1 | 0 | AZ | A | high |  |
| Spirit HR | 1 | 0 | OK | A | high |  |
| Staff Management | 1 | 1 | IL | A | high |  |
| Surge Resources | 1 | 1 | AZ | A | high |  |
| SWBC PEO | 5 | 0 | TX | A | high |  |
| Syndeo Outsourcing | 2 | 0 | KS | A | high |  |
| The Employer Group | 1 | 1 | WI | A | high |  |
| Tilson HR | 1 | 0 | IN | A | high |  |
| TriNet | 7 | 0 | CA | A | high |  |
| Trion Solutions | 2 | 0 | MI | A | high | past expiry |
| Vensure Employer Solutions | 2 | 0 | AZ | A | high |  |
| Vested HR Solutions | 1 | 0 | FL | A | high |  |
| WorkSmart Systems | 1 | 0 | IN | A | high |  |
| Allied Workforce | 1 | 0 | TX | B | high | past expiry |
| collabPEO | 2 | 2 | MI | B | high |  |
| Concurrent HRO | 1 | 0 | CO | B | high |  |
| DmDickason Staff Leasing Company | 1 | 0 | TX | B | high |  |
| Employers One Source Group | 1 | 0 | TX | B | high |  |
| HexagonHR | 1 | 1 | NJ | B | high | past expiry |
| Highpoint Resources | 1 | 0 | TX | B | high |  |
| HR Service Group | 1 | 0 | MD | B | high | past expiry |
| Integrated Employer Solutions | 1 | 0 | UT | B | high |  |
| Intellipro Service | 1 | 0 | CA | B | high |  |
| Oms PEO | 1 | 1 | FL | B | high |  |
| OnePoint HRO | 2 | 0 | CO | B | high |  |
| Opes Companies | 1 | 1 | MO | B | high |  |
| PEOple Premier | 1 | 0 | FL | B | high |  |
| PRemployer | 1 | 1 | AL | B | high |  |
| Professional Employer Resources | 1 | 0 | FL | B | high |  |
| ProSourceSolutions | 1 | 0 | TX | B | high | past expiry |
| RMPersonnel | 1 | 0 | TX | B | high |  |
| Servant HR | 1 | 0 | IN | B | high |  |
| T&T Staff Management | 1 | 0 | TX | B | high |  |
| The Employer Advantage | 1 | 0 | MO | B | high |  |
| The Labor Source | 1 | 0 | FL | B | high |  |
| Transcomp | 1 | 0 | TX | B | high |  |
| WHR Associates | 1 | 1 | FL | B | high |  |
| Workforce Business Services | 1 | 0 | FL | B | high |  |
| 7 Star Hospitality Resource | 1 | 0 | NJ | C | low |  |
| ABS Four | 1 | 0 | FL | C | low |  |
| Accent Employer Solutions | 1 | 0 | TX | C | low |  |
| Access Management | 1 | 1 | AZ | C | low |  |
| Ach Corporation Of America | 2 | 0 | FL | C | low |  |
| Advanstaff | 1 | 0 | NV | C | low | past expiry |
| AdventHealth Team Member Services | 1 | 0 | FL | C | low |  |
| Advisor HR Professionals | 1 | 0 | NC | C | low |  |
| Advisor IRep | 1 | 0 | NC | C | low |  |
| AK Employer Services | 1 | 0 | TN | C | low |  |
| Alliance Business Solutions | 1 | 0 | TX | C | low |  |
| Alliance HR | 1 | 0 | FL | C | low | past expiry |
| Alliance Resource Services | 1 | 1 | AZ | C | low | past expiry |
| Allied Employer Group | 1 | 0 | TX | C | low | past expiry |
| America's Back Office - Midwest | 1 | 0 | AZ | C | low |  |
| American Staff Management | 1 | 0 | FL | C | low |  |
| American United Employers | 1 | 0 | FL | C | low |  |
| Amigo Consultants | 1 | 0 | TX | C | low | past expiry |
| Ampian HR Outsourcing | 1 | 0 | UT | C | low | past expiry |
| APEO | 1 | 0 | NY | C | low |  |
| Apex Employer Solutions Of Florida | 1 | 1 | NY | C | low | past expiry |
| Applied Business Solutions | 1 | 0 | FL | C | low |  |
| Aramark Personnel Services | 1 | 0 | PA | C | low |  |
| AscendHR Energy | 1 | 1 | WV | C | low | past expiry |
| Asl Plus | 1 | 0 | AZ | C | low |  |
| Ataraxis Nevada | 1 | 0 | ID | C | low |  |
| Axios | 1 | 1 | MI | C | low |  |
| B & T Fulton Enterprises | 1 | 0 | TX | C | low |  |
| BCN Resources | 1 | 1 | MI | C | low |  |
| Buoy PEO | 1 | 0 | VA | C | low | past expiry |
| Ca Payroll Solutions | 1 | 0 | TX | C | low |  |
| Canal HR | 1 | 0 | LA | C | low |  |
| Carelon Employment Company | 1 | 1 | IN | C | low |  |
| Caseem | 1 | 0 | TX | C | low |  |
| Ceohr | 2 | 0 | FL | C | low |  |
| Certified PEO | 1 | 0 | TX | C | low |  |
| Co-Advantage Resources | 2 | 0 | FL | C | low |  |
| Coastal Bend HR Solutions | 1 | 0 | TX | C | low | past expiry |
| Cohesive Networks | 2 | 0 | AZ | C | low |  |
| Connectify HR | 1 | 0 | IA | C | low |  |
| Consolidated Benefit Systems | 1 | 0 | TX | C | low |  |
| Continuum HR Of Texas | 1 | 0 | FL | C | low |  |
| Core Benefit Solutions | 1 | 0 | TX | C | low |  |
| Core HR | 1 | 0 | TX | C | low | past expiry |
| Corner Pocket | 1 | 0 | AZ | C | low |  |
| Cornerstone Capital Group | 1 | 0 | NJ | C | low |  |
| Cornerstone Employer Solutions | 3 | 0 | NJ | C | low |  |
| Cornerstone Insurance Placements | 1 | 0 | TX | C | low |  |
| Cornerstone Underwriters | 1 | 0 | NJ | C | low |  |
| CoStaff National Services | 1 | 0 | MI | C | low |  |
| Covenant Strategies | 1 | 0 | TX | C | low | past expiry |
| Cs Professional Employment | 1 | 0 | LA | C | low |  |
| Csi HR America | 1 | 0 | TX | C | low |  |
| Dailey And Wells Communications | 1 | 0 | TX | C | low |  |
| DCXL | 1 | 0 | MD | C | low |  |
| Deluca Enterprises | 1 | 0 | TX | C | low |  |
| Dynamic HR Services | 1 | 0 | MI | C | low |  |
| EA Advantage | 1 | 0 | MO | C | low |  |
| Earls Payroll Solutions | 1 | 0 | TX | C | low | past expiry |
| Easi Texas | 1 | 0 | TX | C | low |  |
| East Texas Quality Care Network | 1 | 0 | TX | C | low |  |
| EIN Alliance | 1 | 1 | WV | C | low |  |
| Elevated Payroll Services | 1 | 0 | TX | C | low |  |
| Elevationhr | 1 | 0 | TX | C | low |  |
| Employee Risk Management Co | 1 | 0 | TX | C | low |  |
| Employer Administration Serv Int'l | 1 | 0 | TX | C | low |  |
| Employer's Resources of Colorado | 1 | 0 | CO | C | low |  |
| Equity HR | 1 | 1 | CA | C | low | past expiry |
| Erapeo | 1 | 0 | TX | C | low |  |
| Esg Administration | 1 | 0 | UT | C | low |  |
| ESG Entities | 1 | 0 | UT | C | low |  |
| Essential HR | 2 | 0 | TX | C | low |  |
| Essential HR Services | 1 | 1 | AZ | C | low |  |
| EssentL Creators | 1 | 1 | NV | C | low |  |
| EvolveHR | 1 | 0 | IL | C | low |  |
| Ezpro Staffing | 1 | 0 | TX | C | low |  |
| Fathom5 | 1 | 0 | TX | C | low |  |
| Focused Business Partners | 1 | 0 | TX | C | low |  |
| Gana Pay | 1 | 0 | FL | C | low | past expiry |
| Garry Bradford Management Company | 1 | 0 | TX | C | low | past expiry |
| Greenleaf HR | 1 | 1 | AZ | C | low | past expiry |
| GTD Benefits | 1 | 0 | FL | C | low |  |
| Gtm Professional Employer Org | 1 | 1 | NY | C | low |  |
| Halcyon HR | 1 | 0 | TX | C | low |  |
| Halcyon HR Partners | 1 | 0 | TX | C | low |  |
| Harbor America Central | 1 | 0 | AZ | C | low |  |
| Harbor America Coastal | 1 | 0 | AZ | C | low |  |
| HCSG Staff Leasing Solutions | 1 | 0 | PA | C | low |  |
| Heart Employee Leasing | 1 | 0 | AZ | C | low |  |
| Higginbotham PEO | 1 | 1 | AZ | C | low |  |
| HR Management | 1 | 1 | AZ | C | low |  |
| Hrmstx | 1 | 0 | TX | C | low |  |
| HRSmarter | 1 | 0 | FL | C | low |  |
| Human Capital Management | 1 | 0 | TX | C | low |  |
| Human Resources and Payroll | 1 | 0 | TX | C | low |  |
| HVSL | 1 | 0 | NY | C | low |  |
| Hybrid HR | 1 | 1 | IL | C | low |  |
| Ideal People Services | 1 | 0 | TX | C | low |  |
| Impact Outsourcing Solutions | 1 | 1 | AZ | C | low |  |
| Infiniti Resource Management Of Sf | 1 | 1 | FL | C | low |  |
| Innerstaff | 1 | 0 | TX | C | low |  |
| Integrity Employee Leasing | 1 | 0 | FL | C | low |  |
| Invo PEO | 4 | 0 | TN | C | low |  |
| Irri*tech Construction | 1 | 0 | TX | C | low |  |
| ISHR | 1 | 0 | UT | C | low | past expiry |
| Isi HR | 1 | 0 | UT | C | low |  |
| J Solutions | 1 | 0 | TX | C | low |  |
| J. Gregory PEO | 1 | 0 | FL | C | low |  |
| Key2cash | 1 | 0 | TX | C | low |  |
| Kismet PEO | 1 | 0 | PA | C | low | past expiry |
| Kl Health | 1 | 0 | TX | C | low |  |
| Kymberly Group Payroll Solutions | 1 | 0 | FL | C | low |  |
| Labcon | 1 | 0 | TX | C | low |  |
| Lcr Resource | 1 | 0 | TX | C | low |  |
| Leading Edge Leadership Group | 1 | 0 | FL | C | low |  |
| Lettuce PEO | 1 | 0 | GA | C | low |  |
| Lutra | 1 | 1 | CO | C | low | past expiry |
| Madison PEO | 1 | 0 | TN | C | low |  |
| Management Solutions Co | 1 | 0 | TX | C | low | past expiry |
| MCS Resources | 1 | 0 | TX | C | low | past expiry |
| MedHQ PEO Services | 1 | 0 | IL | C | low | past expiry |
| Megha Services | 1 | 0 | TX | C | low | past expiry |
| Method HRM | 1 | 0 | TX | C | low | past expiry |
| Meza Employee Management Solutions | 1 | 0 | TX | C | low |  |
| MFD2 | 1 | 0 | FL | C | low |  |
| Mj Staffing Solutions | 1 | 0 | TX | C | low | past expiry |
| Modern HR | 1 | 0 | CA | C | low |  |
| Mutual PEO | 1 | 0 | TN | C | low |  |
| Namely PEO | 1 | 1 | AZ | C | low |  |
| National Employer Services | 1 | 0 | AZ | C | low |  |
| Newton PEO | 1 | 0 | TX | C | low |  |
| Obsidian HR | 1 | 0 | HI | C | low |  |
| OCMI | 1 | 0 | FL | C | low |  |
| Oep Holdings | 1 | 0 | TX | C | low |  |
| Offsite HR | 2 | 0 | AZ | C | low |  |
| OneSource Business Solutions | 1 | 1 | GA | C | low |  |
| Orgone Medical & Health Staffing Assoc | 1 | 0 | TX | C | low | past expiry |
| Pay + Benefits | 1 | 1 | WA | C | low |  |
| Payday | 1 | 0 | FL | C | low |  |
| Payday HR Connections | 1 | 0 | FL | C | low |  |
| Payroll Plus | 1 | 0 | FL | C | low |  |
| Pbs Aso | 1 | 1 | AL | C | low | past expiry |
| PBS of America | 1 | 0 | NY | C | low |  |
| PBS of Central Florida | 1 | 0 | NY | C | low |  |
| PEO Risk Management | 1 | 0 | TX | C | low | past expiry |
| PEO-Gov | 1 | 0 | TX | C | low | past expiry |
| Personnel Management | 1 | 0 | LA | C | low | past expiry |
| Pinnacle PEO | 1 | 0 | TX | C | low |  |
| Pinnacle Swusa | 1 | 0 | TX | C | low |  |
| Pinnacle Workforce | 1 | 0 | TX | C | low |  |
| Platinum-HR | 1 | 0 | AZ | C | low |  |
| Plg PEO | 1 | 0 | AZ | C | low |  |
| Praevo | 1 | 0 | TX | C | low |  |
| Premier Medical Resources | 1 | 0 | TX | C | low |  |
| Prime Source Too | 1 | 0 | AZ | C | low |  |
| Pro PEO | 1 | 0 | TN | C | low |  |
| Pro Resources | 1 | 1 | MN | C | low | past expiry |
| Pro Workforce | 1 | 1 | MN | C | low | past expiry |
| ProCare HR | 1 | 0 | MN | C | low | past expiry |
| Progressive Employer Mgmt Co | 1 | 0 | FL | C | low |  |
| ProService National | 1 | 1 | HI | C | low |  |
| Radiation Billing Solutions | 1 | 0 | TN | C | low |  |
| Remote Professional Services | 1 | 0 | CA | C | low | past expiry |
| Renhill Staffing Services Of Texas | 1 | 0 | TX | C | low |  |
| Riverview Benefits & Services | 1 | 0 | TX | C | low |  |
| RMI Resource Management | 1 | 0 | AZ | C | low |  |
| Rp Employer Solutions Of Texas | 1 | 0 | TX | C | low |  |
| Rp Group | 1 | 0 | TX | C | low |  |
| Sa Restaurant Group Payroll | 1 | 0 | TX | C | low |  |
| Scale Human Capital | 1 | 1 | WA | C | low |  |
| Sharecare Cl | 1 | 0 | GA | C | low | past expiry |
| Sheakley HR | 1 | 1 | AZ | C | low |  |
| Sidecar HR | 2 | 0 | FL | C | low |  |
| Smartpay Payroll Solutions | 1 | 0 | OK | C | low | past expiry |
| Sonderbloom Staff Leasing | 1 | 0 | TX | C | low |  |
| SourcePointe of AL | 1 | 0 | FL | C | low |  |
| South East Employee Leasing | 1 | 0 | FL | C | low |  |
| Sps Employer Risk Management | 1 | 0 | TX | C | low |  |
| Staff One | 4 | 0 | FL | C | low |  |
| Staff Source PEO | 1 | 0 | GA | C | low | past expiry |
| Staff-Line | 1 | 1 | TX | C | low | past expiry |
| Staffing & Payroll Alternative | 1 | 0 | TX | C | low |  |
| Staffing Alternatives | 1 | 0 | TX | C | low |  |
| Strategic Focus | 1 | 0 | TX | C | low | past expiry |
| Strategic HR Management Services | 1 | 0 | FL | C | low |  |
| Strategic Staffing Services | 1 | 0 | FL | C | low |  |
| Streamline Cxo | 1 | 1 | AL | C | low | past expiry |
| Sunpay HR Services | 1 | 0 | AZ | C | low | past expiry |
| Surety HR | 1 | 1 | OH | C | low | past expiry |
| Sw Administration | 1 | 0 | TX | C | low |  |
| Swift Payroll | 1 | 0 | TX | C | low | past expiry |
| Synergy HR | 1 | 0 | IN | C | low | past expiry |
| Tandem Professional Employer Servs | 1 | 0 | AZ | C | low |  |
| Team Ahr | 1 | 0 | CA | C | low |  |
| Team Direct | 1 | 0 | CA | C | low | past expiry |
| Team One Personnel Services | 1 | 0 | TX | C | low | past expiry |
| Team Pfs Direct | 1 | 0 | CA | C | low |  |
| The Arnold Companies | 1 | 0 | TX | C | low |  |
| The New Alliance Group | 1 | 1 | AZ | C | low |  |
| Thr Outsourcing | 1 | 0 | TX | C | low |  |
| Thrive Partners | 1 | 0 | OK | C | low |  |
| Tlr Of Bonita | 1 | 0 | FL | C | low |  |
| Total Human Resources | 1 | 0 | TX | C | low |  |
| Total Lc | 1 | 0 | FL | C | low |  |
| Total Leasing Company | 1 | 0 | FL | C | low |  |
| Trend Outsourcing | 1 | 0 | TX | C | low |  |
| True PEO | 1 | 0 | FL | C | low |  |
| Truhr | 1 | 0 | TX | C | low | past expiry |
| TwentyAI Employ | 1 | 0 | NY | C | low |  |
| Unique Administrative Services Org | 1 | 0 | TX | C | low |  |
| Unique Staff Leasing | 2 | 0 | TX | C | low |  |
| United Benefits Consulting | 1 | 0 | FL | C | low |  |
| United Employee Services | 1 | 0 | FL | C | low |  |
| Upsource PEO | 1 | 0 | OK | C | low |  |
| Vindicare Hospitality | 1 | 0 | TX | C | low | past expiry |
| Vision Employee Services | 1 | 0 | TX | C | low |  |
| Wise PEO | 1 | 0 | TX | C | low | past expiry |
| Workforce Advantage | 1 | 0 | TX | C | low |  |
| Worksite | 3 | 0 | FL | C | low |  |
| Xen | 2 | 2 | OR | C | low |  |

334 Texas-licensed brands.

## Spot-check of 15 random merges

Seeded sample (seed 20261205) of multi-entity brands; verdicts are my manual review of the member names.

| Brand | Members (normalized, up to 6) | Looks right? |
|---|---|---|
| ADP TotalSource | ADP TotalSource [top36]; ADP TotalSource [napeo]; ADP TotalSource [esac]; ADP TotalSource CO [irs]; ADP TotalSource DE [irs]; ADP TotalSource FL [irs] | Yes. Directory brand plus IRS numbered entities (CO/DE/FL/MI/NH) all ADP. |
| Lightsource HR | Lightsource HR [napeo]; Lightsource PEO [TX]; Lightsource PEO [FL]; Lightsource PEO [SC]; Lightsource PEO [CT]; Lightsource PEO [OR] | Probably. NAPEO "Lightsource HR" vs registry "Lightsource PEO"; same stem, plausibly one company. Confirm. |
| Stratus HR | Stratus HR [top36]; Stratus HR [napeo]; Stratus PEO [FL]; Stratus.hr [CT]; Stratus PEO [OR] | Yes. Stratus HR / Stratus PEO / stratus.hr; matches Top-36 Utah Stratus HR. |
| Abel HR | Abel HR [top36]; Abel HR [napeo]; Abel HR [irs]; Abel HR [TX]; Abel HR [FL]; Abel HR [NC] | Yes. Abel HR II/III/IV and Abel HR Inc are IRS siblings on abelhr.com. |
| T&T Staff Management | T&T Staff Management [napeo]; T & T Staff Management [TX]; T & T Staff Management [FL] | Yes. "T&T" vs "T & T" spacing only; correctly NOT merged with unrelated "Staff Management" (GA/IL). |
| Landrum HR | Landrum HR Solutions [top36]; LandrumHR [napeo]; Landrum [esac]; Landrum Professional Employer Services [irs]; Landrum Professional Employer Svcs [TX]; Landrum Professional Employer Services [FL] | Yes. Landrum / LandrumHR / Landrum Professional Employer Services share landrumhr.com. |
| OneSource Employee Management | OneSource Employee Management [napeo]; Onesource Employee Management [TX]; One Source Employee Management [NC]; OneSource Employee Management [SC]; OneSource Employee Management [CT]; OneSource Employee Management [NY] | Yes. One Source / OneSource spacing variants; correctly separate from "OneSource Business Solutions" (GA). |
| SWBC PEO | Swbc PEO [napeo]; SWBC Professional Employer Services [esac]; SWBC Professional Employer Services [irs]; Swbc Professional Employer Servs [TX]; Swbc Professional Employer Services [FL]; SWBC Professional Employer Services [NC] | Yes. SWBC PEO and SWBC Professional Employer Services I-III (TX). |
| ESI (eEmployers Solutions, Inc.) | ESI (eEmployers Solutions, Inc.) [napeo]; eEmployers Solutions [esac]; Eemployers Solutions [TX]; Eemployers Solutions [FL]; eEmployers Solutions [NC]; eEMPLOYERS SOLUTIONS [NE] | Yes. ESI is the NAPEO abbreviation of eEmployers Solutions. |
| Avitus Group | Avitus Group [top36]; Avitus [TX]; Avitus [FL]; Avitus [NC]; Avitus [SC]; Avitus [NE] | Yes. Avitus vs Avitus Group (Montana Top-36). |
| Questco | Questco [top36]; Questco [napeo]; Questco HR [irs]; Questco HR [TX]; Questco Companies [KY]; Questco Holdings [MO] | Yes. Questco HR / Companies / Holdings are the same group (Top-36 Questco). |
| Rippling PEO | Rippling PEO [top36]; Rippling PEO [napeo]; Rippling PEO [TX]; Rippling PEO [FL]; Rippling PEO [NC]; Rippling PEO 1, Inc., Rippling PEO [CT] | Yes. Rippling PEO 1, Inc. and group entities. |
| The Employer Advantage | The Employer Advantage [irs]; The Employer Advantage [TX]; The Employer Advantage [CT]; Employer Advantage [OK]; The Employer Advantage [NY]; The Employer Advantage [OR] | Yes. With and without "The"; same company (MO, employeradvantage.com). |
| TriNet | TriNet [top36]; TriNet [napeo]; TriNet Group [esac]; TriNet HR III-B [irs]; Trinet HR [TX]; Trinet HR Iii-A [TX] | Mostly. TriNet HR I-XI entities correct; SOI 23 of FL and AmLease attached from group-filing text only, confirm. |
| AlphaStaff | AlphaStaff [top36]; AlphaStaff [esac]; Alpha Staff [TX]; Alpha Staff Systems [TX]; Alpha Nspeo [TX]; Alphastaff [FL] | Mostly. AlphaStaff / Alpha Staff Systems correct; "Alpha FLA/NJ1/NY/NSPEO/ASO" assumed AlphaStaff sub-entities, confirm. |

## Known gaps

- 13 of ~30 licensing/registering states have public bulk lists; AR, MI, ND, TN, WA, ME and others need NAIC SBS single-name lookups. PEOs licensed only in unlisted states and absent from NAPEO/ESAC/IRS are missing.
- Stale lists: CT 2023-09, OK 2019-06, SC 2022-07; MO list is abbreviated and names-only; UT/MT/KY are names only (no city/website).
- Group filings in CT/SC/MO were truncated at source; entity counts for those brands are floors.
- Generic-key merging can still miss affiliates with unrelated names (e.g. acquired brands) and can occasionally over-merge short names; alias map covers the large groups only. Vensure's 100+ acquired brands are mostly NOT merged because no input source names them.
- Only Top-36 publishes size; most brands have no WSE figure. NAPEO/ESAC `states_served` and `hq_state` are partly unreliable (HQ AL/AK artifact, ESAC "first office listed").
- No website for most registry-only brands; contacts are not collected here.
- International/global-employment entries in NAPEO (e.g. no HQ state, EOR providers) are kept and flagged by missing HQ.

## How to rerun

```
cd /Users/thomasmundheim/Development/LDRGLPRx
python3 -I docs/launch/at-work-b2b/peo/build_master.py
```

Rewrites `peo-master.csv`, `peo-excluded.csv`, and this README. To add an alias, append to `ALIASES` in the script. To refresh inputs, replace the CSVs in `raw/` (same 12-column format).
