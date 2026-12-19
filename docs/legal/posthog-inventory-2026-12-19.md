# PostHog: what was stored before the 2026-12-19 fix

Read-only counts taken 2026-12-19 from project 496350 (US). Totals only; no recording was opened and nothing was deleted. PostHog has no BAA with us. Counts include our own testing and some bots.

| What | Amount |
|---|---|
| Records, July 3 to December 19, 2026 | 30,446 from 721 visitors |
| Visitors who opened a health page (assessment, consult, GLP, patch, Rx questionnaires, Heritage, reorder, pull-up) | 269 |
| Recorded taps on those pages | 3,871 from 82 visitors |
| Of those, taps on something labeled Yes or No | 606 |
| Screen recordings on file (from November 19 on) | 122, from 60 browsers; 80 include a health page |
| Failed health question ids (patch) | 1 |
| Orders by product (`lp_glp1_purchase`, `lp_patch_purchase`) | 2 GLP, 16 patch |
| Nursing-home calculator bands (age, net worth, state) | 8 from 2 visitors |
| Name or email profiles | 0 |
| Records holding an email address | 1, a my4mlife.com address |
| Records with an internet (IP) address | 30,446, all of them |
| Records with a city | 20,039 |

Not found: assessment scores as event fields, `#audit=` links, customer email addresses in page addresses.
Not checked: what the recordings show, including whether typed text was masked.
Oldest recording is 30 days old, which looks like a 30-day expiry; not confirmed in the plan settings.
