"""Build peo-target-list.csv from peo-master.csv using the 0-100 desk rubric in peo-strategy.md (d).
Run: python3 -I build_targets.py <master.csv> <out.csv>
"""
import csv, sys

src, out = sys.argv[1], sys.argv[2]
rows = list(csv.DictReader(open(src)))

M1 = [
    'ADP TotalSource', 'Vensure Employer Solutions', 'Insperity', 'TriNet', 'Paychex PEO (incl. Oasis)',
    'BBSI (Barrett Business Services)', 'G&A Partners', 'CoAdvantage', 'FrankCrum', 'Justworks',
    'Rippling PEO', 'Group Management Services (GMS)', 'ProService Hawaii', 'DecisionHR',
    'Resourcing Edge (OneDigital)', 'Engage PEO (S2 HR)', 'AlphaStaff', 'ExtensisHR', 'PrestigePEO',
    'Landrum HR', 'Gusto PEO', 'Deel PEO', 'Sequoia One', 'Helpside (incl. High Road PEO)',
    'Regis HR Group', 'Avitus Group', 'Abel HR', 'Alcott HR', 'Tilson HR', 'Peoplease Group',
]
assert len(M1) == 30, len(M1)
GIANT_SLOW = {'ADP TotalSource', 'Vensure Employer Solutions', 'Insperity', 'TriNet', 'Paychex PEO (incl. Oasis)',
              'BBSI (Barrett Business Services)', 'Justworks', 'Rippling PEO', 'Gusto PEO', 'Deel PEO'}
GLOBAL_EOR = {'G-P (Globalization Partners)', 'Oyster HR', 'OI Group of Companies'}
FOUNDER_LED = {'Nextep', 'Abel HR', 'Landrum HR', 'Amplify PEO'}
OK_DRIVE = {'Nextep', 'Spirit HR', 'Kruse PEO', 'Thrive PEO'}  # Oklahoma, drivable from DFW
# Certifications from top-peos.csv where the master lacks them (confirm)
CERT_OVERRIDE = {'Vensure Employer Solutions': {'esac', 'cpeo'}}
# Reach override where revenue scale is public but WSEs are not (confirm)
REACH_OVERRIDE = {'Paychex PEO (incl. Oasis)': 31}

FIT = {  # (points 0-10, short reason)
    'Insperity': (8, 'EAP via Optum is reactive, prevention gap; partner site; buyer target (fit 4)'),
    'TriNet': (9, 'own research ranks mental health the #1 health benefit; strategic alliances program; buyer target (fit 3)'),
    'Justworks': (8, 'perks already include mental-health apps, so brain health is a natural add; buyer target (fit 4)'),
    'ExtensisHR': (6, 'publishes a mental-wellness guide for brokers; active referral program'),
    'CoAdvantage': (4, 'partner program with co-marketing; merged with PrimePay 2025'),
    'Paychex PEO (incl. Oasis)': (5, 'PEO channel partner program; buyer target (fit 4)'),
    'ADP TotalSource': (5, 'largest PEO; broker program; buyer target (fit 4)'),
    'Vensure Employer Solutions': (8, 'roll-up of 100+ brands, one deal reaches many; buyer target (fit 5)'),
    'Resourcing Edge (OneDigital)': (6, 'OneDigital = broker + PEO + M&A group in one; buyer target (fit 4)'),
    'Engage PEO (S2 HR)': (5, 'regional roll-up (bought Aspen HR Dec 2025); buyer target (fit 3)'),
    'PrestigePEO': (5, 'acquisitive (O2 Employment Jan 2026); buyer target (fit 3)'),
    'G&A Partners': (4, 'published a NAPEO white paper; thought-leader posture'),
    'Rippling PEO': (6, 'app marketplace route; buyer target (fit 3)'),
    'Gusto PEO': (6, 'SMB benefits platform; buyer target (fit 3)'),
    'Stratus HR': (2, 'claims 99% client retention; retention-minded'),
    'FrankCrum': (2, '4,800+ clients; owns its comp carrier (risk-minded)'),
    'BBSI (Barrett Business Services)': (2, 'branch-based, local in-person model'),
    'Comploy': (2, 'construction niche (midlife trades workforce)'),
    'DecisionHR': (2, 'new majority owner Nov 2025, likely seeking differentiation'),
    'Questco': (2, 'Texas (The Woodlands)'),
    'Employer Flexible': (3, 'Texas-focused, Houston to DFW (Plano office); small enough to move fast'),
    'Nextep': (2, 'founder-led'),
}
ROUTE_NOTES = {
    'Aspen HR PEO': 'Acquired by Engage PEO (Dec 2025): route through Engage, do not contact separately',
    'Propel PEO': 'Likely Propel HR, acquired by OneDigital (confirm): route through OneDigital / Resourcing Edge',
    'ProService - AdvanStaff HR - ProCare - Obsidian HR': 'Probable duplicate of ProService Hawaii: contact once',
    'Southeast Personnel Leasing': 'Probable duplicate of SouthEast Personnel Leasing (SPLI): contact once',
    'American One Source Southwest': 'Probable sibling of American One Source (Waco): contact once',
    'simplicityHR by ALTRES': 'Sibling of Altres (Honolulu): contact once',
    'Arkenstone Defense': 'Probable sibling of Arkenstone Systems: contact once',
}
BUYER_OVERLAP = {'Vensure Employer Solutions', 'Insperity', 'Justworks', 'Resourcing Edge (OneDigital)',
                 'Paychex PEO (incl. Oasis)', 'ADP TotalSource', 'TriNet', 'Engage PEO (S2 HR)', 'PrestigePEO',
                 'Rippling PEO', 'Gusto PEO'}
MEETING_MONTH = {'Vensure Employer Solutions': 'Jan', 'Insperity': 'Jan', 'Resourcing Edge (OneDigital)': 'Jan',
                 'Justworks': 'Feb', 'Engage PEO (S2 HR)': 'Mar', 'PrestigePEO': 'Mar', 'G&A Partners': 'Mar',
                 'CoAdvantage': 'Mar', 'Paychex PEO (incl. Oasis)': 'Apr', 'ADP TotalSource': 'May (via ADP)',
                 'Rippling PEO': 'May', 'Gusto PEO': 'May', 'TriNet': 'May'}


def n_states(x):
    return len(x['states_licensed'].split())


def penalty(notes):
    p = 0
    for k in ('Name looks like a non-PEO', 'FL group-member artifact', 'STALE registry only', 'confirm still operating'):
        if k in notes:
            p = max(p, 10)
    if 'All TX licenses past expiry' in notes:
        p = max(p, 5)
    return p


def score(x):
    b = x['brand']
    w = int(x['wse_estimate']) if x['wse_estimate'] else 0
    ents = int(x['legal_entities_count'] or 0)
    st = n_states(x)
    # R1 reach 0-35
    if w >= 250000: r1 = 35
    elif w >= 100000: r1 = 31
    elif w >= 50000: r1 = 27
    elif w >= 20000: r1 = 23
    elif b in REACH_OVERRIDE: r1 = REACH_OVERRIDE[b]
    elif x['in_top36'] == 'Y': r1 = 18
    elif ents >= 10 or st >= 10: r1 = 14
    elif ents >= 5 or st >= 6: r1 = 11
    elif ents >= 2 or st >= 3: r1 = 8
    else: r1 = 5
    # R2 credentials 0-15
    certs = set()
    if x['esac'] == 'Y': certs.add('esac')
    if x['irs_cpeo'] == 'Y': certs.add('cpeo')
    if x['napeo_member'] == 'Y': certs.add('napeo')
    certs |= CERT_OVERRIDE.get(b, set())
    r2 = 5 * len(certs)
    # R3 speed to yes 0-20
    if b in GLOBAL_EOR: r3 = 3
    elif b in GIANT_SLOW or w >= 250000: r3 = 5
    elif w >= 50000: r3 = 10
    elif x['tier'] == 'A': r3 = 16
    elif x['tier'] == 'B': r3 = 15
    else: r3 = 8
    if b in FOUNDER_LED: r3 = min(20, r3 + 3)
    # R4 home region 0-10
    hq = x['hq_state']
    if hq == 'TX': r4 = 10
    elif hq in ('OK', 'LA', 'AR', 'NM'): r4 = 6
    elif 'TX' in x['states_licensed'].split(): r4 = 4
    else: r4 = 0
    # R5 client concentration 0-5 (FL, CA, NY, TX hold just over half of PEO clients)
    big4 = {'FL', 'CA', 'NY', 'TX'}
    if hq in big4: r5 = 5
    elif big4 & set(x['states_licensed'].split()): r5 = 2
    else: r5 = 0
    # R6 fit signals 0-10
    r6 = FIT.get(b, (0, ''))[0]
    # R7 data confidence 0-5
    r7 = {'high': 5, 'medium': 3}.get(x['confidence'], 0)
    total = r1 + r2 + r3 + r4 + r5 + r6 + r7 - penalty(x['notes'])
    return max(0, min(100, total)), certs


def motion(x):
    b = x['brand']
    if b in M1: return 1
    if b in GLOBAL_EOR: return 3
    if x['hq_state'] == 'TX' or b in OK_DRIVE: return 4
    if x['tier'] == 'C': return 3
    return 2


def why(x, certs, m):
    b = x['brand']
    parts = []
    if x['wse_estimate']:
        parts.append(f"~{int(x['wse_estimate']):,} WSEs")
    elif x['size_signal'] and x['size_signal'] not in ('Not stated', 'Not disclosed'):
        parts.append(x['size_signal'].split(';')[0])
    loc = ', '.join(p for p in (x['hq_city'], x['hq_state']) if p)
    if loc: parts.append(f'HQ {loc}')
    st = n_states(x)
    if x['tier'] == 'C':
        parts.append(f"registry-only, licensed in {st} state lists ({x['states_licensed']})")
    else:
        if st: parts.append(f'licensed in {st} of 13 listed states')
        if certs:
            parts.append('+'.join(sorted(c.upper() if c != 'napeo' else 'NAPEO' for c in certs)))
    if FIT.get(b): parts.append(FIT[b][1])
    if b in GLOBAL_EOR: parts.append('global EOR, low fit for US small-business clients')
    if x['hq_state'] == 'TX' and m == 1: parts.append('Texas: meet in person')
    if b in OK_DRIVE: parts.append('Oklahoma, a drive from DFW')
    if b in ROUTE_NOTES: parts.append(ROUTE_NOTES[b])
    if 'All TX licenses past expiry' in x['notes']: parts.append('TX license dates past expiry (confirm renewal)')
    for k, label in (('Name looks like a non-PEO', 'name looks non-PEO (verify)'),
                     ('FL group-member artifact', 'possible FL group-member artifact (verify)'),
                     ('STALE registry only', 'only on a stale registry list (verify)'),
                     ('confirm still operating', 'confirm still operating')):
        if k in x['notes']: parts.append(label)
    return '; '.join(parts)


def first_step(x, m):
    b = x['brand']
    if b in ROUTE_NOTES and ('route through' in ROUTE_NOTES[b] or 'contact once' in ROUTE_NOTES[b]):
        return 'Do not contact separately; ' + ROUTE_NOTES[b].split(':')[-1].strip()
    if b in BUYER_OVERLAP:
        mm = MEETING_MONTH.get(b, 'per calendar')
        return (f'Partnership first. Calendar of record is buyers/meetings-2027.md ({mm}); '
                'map benefits/product + partnerships + one regional leader; 3-touch top-30 sequence (seq 2)')
    if m == 1:
        mm = MEETING_MONTH.get(b)
        extra = f' ({mm}, per meetings-2027.md)' if mm else ''
        return ('Map 3 roles on company site/LinkedIn (benefits or product lead, partnerships, regional president); '
                f'3-touch top-30 sequence (seq 2){extra}; ask for NAPEO meeting in Sep')
    if m == 4:
        if x['tier'] == 'C':
            return 'Verify TX license is current and website is live; then ask a DFW/Houston broker for a warm intro; in-person coffee offer (seq 1 + seq 6)'
        return 'Ask a Texas broker or talk host for a warm intro; in-person meeting 10-4; lead with pilot on your own staff first (seq 6), then seq 1'
    if m == 3:
        if b in GLOBAL_EOR:
            return 'Park. Reach only through NAPEO/marketplace presence; no direct sequence'
        return 'Verify: license current, website live, real PEO (not a group member). If real, move to Motion 2 (seq 1); if not, reach via marketplace/NAPEO/PEO Insider only'
    if not x['website'] or 'napeo.org' in x['website']:
        return 'Find the company website and contact page; then 4-touch regional sequence (seq 1) to the CEO or benefits lead'
    return 'Confirm contact page and CEO/benefits lead on the company site; 4-touch regional sequence (seq 1)'


picked = []
for x in rows:
    if x['tier'] in ('A', 'B') or (x['tier'] == 'C' and n_states(x) >= 2):
        s, certs = score(x)
        m = motion(x)
        site = '' if 'napeo.org' in x['website'] else x['website']
        picked.append({
            'brand': x['brand'], 'tier': x['tier'], 'motion': m, 'score': s,
            'wse_estimate': x['wse_estimate'], 'hq_state': x['hq_state'], 'website': site,
            'why': why(x, certs, m), 'first_step': first_step(x, m), 'status': 'not contacted',
            '_w': int(x['wse_estimate'] or 0),
        })
# Duplicates / routed rows sink below their parent
for p in picked:
    if p['brand'] in ROUTE_NOTES:
        p['score'] = min(p['score'], 20)
picked.sort(key=lambda p: (-p['score'], -p['_w'], p['tier'], p['brand'].lower()))
seen = set()
for p in picked:
    if p['brand'] in seen:
        p['why'] += '; same display name as a higher-ranked row (separate registry entity): contact once'
        p['first_step'] = 'Do not contact separately; covered by the higher-ranked row of the same name'
    seen.add(p['brand'])
cols = ['priority_rank', 'brand', 'tier', 'motion', 'score', 'wse_estimate', 'hq_state', 'website', 'why', 'first_step', 'status']
with open(out, 'w', newline='') as f:
    wr = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore')
    wr.writeheader()
    for i, p in enumerate(picked, 1):
        p['priority_rank'] = i
        wr.writerow(p)
from collections import Counter
print('rows', len(picked), Counter(p['tier'] for p in picked), Counter(p['motion'] for p in picked))
for p in picked[:45]:
    print(p['priority_rank'], p['brand'], p['tier'], p['motion'], p['score'], p['hq_state'])
