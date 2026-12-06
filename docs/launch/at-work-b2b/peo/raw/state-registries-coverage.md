# State PEO registry coverage (checked 2026-12-05)

Output: `state-registries.csv` (3,643 rows, deduped by legal name + state within each state's list; the same PEO appears in many states by design). Many rows are numbered sub-entities of one PEO (ADP TotalSource FL XI, Paychex PEO III, etc.); roll up by parent when merging. City splitting for NC/SC/NY/OR is auto-parsed (confirm).

## States with a public list, rows captured

| State | Agency / list | Rows | URL | Notes |
|---|---|---|---|---|
| TX | TDLR PEO license CSV (active licenses, updated daily; regular + limited) | 499 | https://www.tdlr.texas.gov/dbproduction2/ltslsrvc.csv | License number, expiry, business city/state |
| FL | DBPR employee leasing extract (EL, group GL/GM, de minimis DM/DS/DL; controlling persons and shareholders excluded) | 752 | https://www2.myfloridalicense.com/sto/file_download/extracts/lic63elc.csv | License code in notes; DS/DL codes marked confirm |
| NY | DOL currently registered PEOs as of 2026-12-01 | 346 | https://dol.ny.gov/professional-employer-organization-peo-list | |
| OR | WCD active worker leasing (PEO) licensees as of 2026-12-01 | 295 | https://wcd.oregon.gov/employer/worker-leasing/Documents/wlcactive.pdf | License numbers |
| NC | DOI licensed active PEOs (page modified 2026-10-06) | 247 | https://www.ncdoi.gov/licensees/professional-employer-organizations-peos/licensed-active-professional-employer-organizations | |
| UT | Insurance Dept PEO list, updated 07/2025 | 411 | https://insurance.utah.gov/wp-content/uploads/CurrentPEOs.pdf | Names only |
| MO | SOS registered PEO list | 215 | https://sos.mo.gov/peo_list | Server blocks scripts; read through WebFetch summarizer and I abbreviated repeat numbered sub-entities. Names only; treat as partial (confirm) |
| MT | DLI licensed PEO list | 177 | https://erd.dli.mt.gov/work-comp-regulations/professional-employer-organizations/ | Names only |
| KY | Labor Cabinet approved PEOs as of 2026-05-15 | 155 | https://elc.ky.gov/Workers-Compensation/Workers%20Compensation/Approved%20PEOs%205-15-26.pdf | Names only |
| CT | DOL PEO list dated 2023-09-12 | 253 | https://portal.ct.gov/dol/-/media/dol/2022-new-design-system/divisions/wage-and-workplace-standards/peo_list_9-12-2023.pdf | Stale; first entity of group filings used as the name |
| NE | DOL PEO listing | 88 | https://dol.nebraska.gov/LaborStandards/Resources/PEOs/PEOListing | Address + city |
| OK | Insurance Dept list as of 2019-06-18 | 120 | https://www.oid.ok.gov/wp-content/uploads/2019/11/190619_OKLAHOMA-REGISTERED-PEOS.pdf | Stale; current data via NAIC SBS lookup (single-name search only) |
| SC | Consumer Affairs active PEO licensees, 7/2022 | 85 | https://consumer.sc.gov/sites/consumer/files/Documents/License%20Lookup/Active_PEO_Licensees_7.2022.pdf | Stale; group filings truncated, first entity used |

## States checked with no bulk public list obtained

| State | Finding |
|---|---|
| AR | Insurance Dept points to NAIC SOLAR company search (https://sbs.naic.org/solar-web/pages/public/stateServices.jsf?state=AR); search-only, no download found |
| MI | LARA licenses PEOs (MiCLEAR verify-a-license only); no list |
| ND | Secretary of State licenses PEOs; no list on page (data list requests are a separate paid service) |
| TN | TDCI says no downloadable licensee data; NAIC lookup / open records request |
| WA | ESD registers PEOs; no public list found |
| ME | Bureau of Consumer Credit Protection registers employee leasing; no list found |
| CO, GA, IL, LA, MN, NH, NM, VT, VA, WI, AZ | Searched; no public list found (several states do not license PEOs or only offer license-by-name lookups). Not checked individually in depth |
| MD | Does not license/register PEOs (per MIA study) |

Gaps: AR, MI, ND, TN, WA, ME, and the statutory-registration states above (NAIC SBS / state lookups are single-name only). Other states (AL, ID, NV, NH, etc.) not checked.
