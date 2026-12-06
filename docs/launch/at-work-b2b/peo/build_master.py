#!/usr/bin/env python3
"""Build the brand-level national PEO master list.

Run:  python3 -I docs/launch/at-work-b2b/peo/build_master.py
Reads  docs/launch/at-work-b2b/peo/raw/*.csv  (+ industry-facts.md for context only)
Writes docs/launch/at-work-b2b/peo/peo-master.csv, peo-excluded.csv, README.md
Standard library only. Deterministic (fixed random seed for the spot-check sample).
"""
import csv, os, re, random, collections, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
TODAY = datetime.date(2026, 12, 5)
NAPEO_TOTAL = 502

STATES = set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR VI'.split())
STATE_NAMES = {'alabama','alaska','arizona','arkansas','california','colorado','connecticut','delaware','florida','georgia','hawaii','idaho','illinois','indiana','iowa','kansas','kentucky','louisiana','maine','maryland','massachusetts','michigan','minnesota','mississippi','missouri','montana','nebraska','nevada','new hampshire','new jersey','new mexico','new york','north carolina','north dakota','ohio','oklahoma','oregon','pennsylvania','rhode island','south carolina','south dakota','tennessee','texas','utah','vermont','virginia','washington','west virginia','wisconsin','wyoming'}
SAFE_SUFFIX_CODES = STATES - {'IN','OR','ME','HI','OK','DE','LA','ID','AL','AK','AR','DC','PR','VI','CO'}
REG_STATE = {'Texas':'TX','Florida':'FL','New York':'NY','Oregon':'OR','North Carolina':'NC','Utah':'UT','Missouri':'MO','Montana':'MT','Kentucky':'KY','Connecticut':'CT','Nebraska':'NE','Oklahoma':'OK','South Carolina':'SC'}
STALE_STATES = {'CT':'CT list dated 2023-09','OK':'OK list dated 2019-06','SC':'SC list dated 2022-07'}
SUF = {'llc','inc','incorporated','corp','corporation','lp','llp','ltd','co','company','l','c','pllc','lllp','a','dba','the','limited','liability'}
ROMAN = {'i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi','xvii','xviii','xix','xx','xxi','xxii','xxiii','xxiv','xxv','xxvi','xxvii','xxviii','xxix','xxx'}
GENERIC_ONLY = {'services','solutions','group','hr','human','resources','all','list','instructions','as','of','and','peo','company','newly','added','admin','management_x'}
NUMWORDS = {'one','two','three','four','five','six','seven','eight','nine','ten'}
GENERIC_WORDS = {'employer','employers','employee','services','service','solutions','alliance','applied','simple','total','synergy','national','american','premier','access','advantage','united','universal','professional','business','personnel','staff','staffing','labor','payroll','benefit','benefits','management','alpha','pro','strategic','integrated','quality','team','people'}
BAD_DOMAINS = {'napeo.org','esac.org','facebook.com','linkedin.com','google.com'}
NOISE_RE = re.compile(r"\\bplease\\b|click|instructions|application|payment|okta|submit|montana code|administrative rules|client addition|after paying|due to added|you may pay|if you have already|for most recent|newly added|^as of|^list$|^all$|test peo|online payment|^surety bond$|^peo (initial|renewal|regulations|gov|admin)|epass|^group$|^services$", re.I)
ADDR_RE = re.compile(r"^\d+\s.*\b(ave|avenue|st|street|road|rd|drive|dr|blvd|lane|place|suite|ste|market|main)\b", re.I)
NONPEO_RE = re.compile(r"hospital|university|foundation|dialysis|radiation|health system|surgical|restaurant|hospitality|medical|care network|orthopaedic|renal|physicians|healthcare|insurors|insurance|underwriters|capital group", re.I)

# --- hand-curated brand aliases: (brand label, [regexes on spaced normalized name], note) ---
A = lambda b, pats, note='': (b, [re.compile(p) for p in pats], note)
ALIASES = [
 A('ADP TotalSource', [r'^adp( total ?source| ts|$| group)', r'^adp total source'], ''),
 A('Insperity', [r'^insperity', r'^administaff'], 'Administaff = former Insperity name'),
 A('TriNet', [r'^trinet', r'^soi( 23)?( of)?$', r'^amlease'], 'SOI 23 of FL and AmLease grouped with TriNet via OK/CT group-filing text (confirm)'),
 A('Paychex PEO (incl. Oasis)', [r'^paychex', r'^oasis (outsourcing|ahr|deg|dhr|hr|staffing)', r'^employers? alliance\b', r'^employer s alliance', r'^hr outsourcing associates'], 'Oasis = Paychex PEO; Employers Alliance and HR Outsourcing Associates grouped via Oasis group filings in OK/CT/MO lists (confirm)'),
 A('Justworks', [r'^justworks'], ''),
 A('Vensure Employer Solutions', [r'^vensure', r'^emplicity', r'^staffpay'], 'Emplicity is a Vensure division since June 2024 (top-peos.csv); StaffPay LLC is the legal entity dba Emplicity (NY DOL); other Vensure acquisitions not merged unless a source says so'),
 A('Employer Flexible', [r'^employer flexible', r'^flexible$'], 'Kept separate from Vensure (no source ties them)'),
 A('ExtensisHR', [r'^extensis'], ''),
 A('Engage PEO (S2 HR)', [r'^engage', r'^s2 hr', r'^fusion employer services'], 'S2 HR Solutions entities use engagepeo.com (IRS list); Fusion Employer Services grouped via registry group filing (confirm)'),
 A('G&A Partners', [r'^g and (outsourcing|partners|a\b)', r'^gnapartners'], ''),
 A('CoAdvantage', [r'^co ?advantage', r'^coad$', r'^primepay'], 'CoAdvantage merged with PrimePay June 2025 (top-peos.csv)'),
 A('Sequoia One', [r'^sequoia'], ''),
 A('AlphaStaff', [r'^alpha ?staff', r'^alpha (fla|ny|nj|nspeo|nypeo|aso|ga|services)', r'^alphaga'], 'Short "Alpha NY/NJ/Fla" registry names assumed AlphaStaff sub-entities (confirm)'),
 A('Questco', [r'^questco'], ''),
 A('Asure PEO', [r'^asure'], ''),
 A('Helpside (incl. High Road PEO)', [r'^helpside', r'^high road'], 'Helpside merged with High Road PEO Oct 2025 (top-peos.csv)'),
 A('BBSI (Barrett Business Services)', [r'^bbsi', r'^barret+ business services'], ''),
 A('Rippling PEO', [r'^rippling'], ''),
 A('Deel PEO', [r'^deel'], ''),
 A('DecisionHR', [r'^decision ?hr'], ''),
 A('Abel HR', [r'^abel (hr|peo)'], ''),
 A('Resourcing Edge (OneDigital)', [r'^resourcing edge', r'^onedigital', r'^adaptive ?hr'], 'AdaptiveHR grouped with Resourcing Edge via registry group filing (confirm)'),
 A('Group Management Services (GMS)', [r'^group management services', r'^gms( |$)'], ''),
 A('Landrum HR', [r'^landrum'], ''),
 A('LBMC Employment Partners', [r'^lbmc'], ''),
 A('Nextep', [r'^nextep'], ''),
 A('FrankCrum', [r'^frank ?crum'], ''),
 A('PrestigePEO', [r'^prestige', r'^pathgoal', r'^stafflink'], 'Pathgoal and Stafflink grouped with Prestige via NY/MO group filings (confirm)'),
 A('SWBC PEO', [r'^swbc'], ''),
 A('Spirit HR', [r'^spirit (hr|human)'], ''),
 A('Alcott HR', [r'^alcott'], ''),
 A('Gusto PEO', [r'^gusto'], ''),
 A('Peoplease Group', [r'\bpeoplease\b', r'^transport leasing contract', r'^payroll plus global'], 'Transport Leasing/Contract and Payroll Plus Global are Peoplease affiliates per registry group-filing labels (confirm)'),
 A('Niural', [r'^niural'], ''),
 A('Oasis Outsourcing (see Paychex)', [], ''),
]
KNOWN_LARGE = {a[0] for a in ALIASES[:25]} | {'Nextep','FrankCrum'}

def toks(name):
    n = name.lower().replace('&', ' and ').replace("'", '').replace('’', '')
    n = re.split(r'\s(?:d/b/a|dba|a/k/a|aka|f/k/a|fka|doing business as)\s', n)[0]
    n = re.sub(r'[^a-z0-9 ]', ' ', n)
    n = re.sub(r'\bhuman resources\b', 'hr', n)
    return [t for t in n.split() if t not in SUF]

def strip_tail(t, orig_upper_tokens=None):
    t = list(t)
    while t:
        x = t[-1]
        if x == 'sub' and len(t) > 1:
            t.pop(); continue
        if x in NUMWORDS and len(t) >= 3 and t[-2] != 'of':
            t.pop(); continue
        if x in ROMAN or re.fullmatch(r'\d+[a-z]?|[a-d]', x) or x == 'peo' and len(t) > 1:
            if len(t) == 1: break
            t.pop(); continue
        if len(t) >= 3 and t[-2] == 'of' and (x.upper() in STATES or x in STATE_NAMES):
            t = t[:-2]; continue
        if len(t) >= 2 and x.upper() in SAFE_SUFFIX_CODES and len(x) == 2:
            t.pop(); continue
        break
    return t

def spaced(name):
    return ' '.join(strip_tail(toks(name)))

def generic_key(name):
    s = ''.join(strip_tail(toks(name)))
    for _ in range(3):
        m = re.sub(r'(hro?|peo|human|resources|group|holdings|companies)$', '', s)
        if len(m) >= 4 and m != s and m not in GENERIC_WORDS: s = m
        else: break
    return s

def domain(url):
    u = (url or '').strip().lower()
    if not u.startswith('http'): return ''
    h = re.sub(r'^https?://', '', u).split('/')[0].split(':')[0]
    parts = h.split('.')
    if len(parts) < 2: return ''
    d = '.'.join(parts[-2:])
    return '' if d in BAD_DOMAINS else d

def clean_display(name):
    n = re.split(r'\s(?:d/b/a|dba|a/k/a|fka|f/k/a)\s', name, flags=re.I)[0]
    n = re.sub(r',?\s*\b(llc|l\.l\.c\.|inc\.?|incorporated|corp\.?|corporation|l\.p\.|lp|ltd\.?|llp)\.?\s*$', '', n.strip(), flags=re.I).strip(' ,.')
    n = re.sub(r'\s+(of\s+)?[A-Z]{2}$', '', n) if re.search(r'\s[A-Z]{2}$', n) and n.split()[-1] in SAFE_SUFFIX_CODES and len(n.split()) > 2 else n
    parts = n.split()
    while len(parts) > 1 and (parts[-1].lower().strip('.,') in ROMAN or parts[-1].lower() in NUMWORDS and len(parts) > 2 or parts[-1].lower() == 'sub' or re.fullmatch(r'\d+[A-Za-z]?', parts[-1])):
        parts.pop()
    n = ' '.join(parts).strip(' ,.')
    n = re.sub(r'(,|\s)+(inc|llc|corp|ltd)\.?(?=\s*-|\s*$)', '', n, flags=re.I)
    n = re.sub(r'[\s-]+u\.?s\.?(a)?\.?$', '', n, flags=re.I).strip(' ,.-')
    if n.isupper() and len(n) > 4:
        fix = {'HR':'HR','PEO':'PEO','ADP':'ADP','LLC':'LLC','II':'II','USA':'USA','HRO':'HRO','LP':'LP','NY':'NY','PHR':'PHR','ESI':'ESI','AOS':'AOS'}
        n = ' '.join('-'.join(fix.get(x, x.capitalize()) for x in w.split('-')) for w in n.split())
    return n

def parse_states(txt):
    t = txt or ''
    if re.search(r'\bALL\b|All 50', t): return {'ALL'}
    return {s for s in re.findall(r'\b[A-Z]{2}\b', t) if s in STATES}

def parse_wse(txt):
    best = 0
    for m in re.finditer(r'~?\s*([\d][\d,\.]*)\s*([KkMm])?\+?\s*(?:avg paid |average |avg )?WSEs?\b', txt or ''):
        try: v = float(m.group(1).replace(',', ''))
        except ValueError: continue
        k = (m.group(2) or '').upper()
        v *= 1000 if k == 'K' else 1_000_000 if k == 'M' else 1
        best = max(best, int(v)); break
    return best

def load(fname, stype):
    out = []
    with open(os.path.join(RAW, fname), newline='', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            r = {k: (v or '').strip() for k, v in r.items()}
            r['stype'] = stype
            r['rstate'] = ''
            if stype == 'registry':
                m = re.match(r'(.+?) PEO registry', r['source'])
                r['rstate'] = REG_STATE.get(m.group(1), '') if m else ''
            out.append(r)
    return out

def main():
    recs = []
    for fn, st in [('top-peos.csv','top36'),('napeo.csv','napeo'),('esac.csv','esac'),('irs-cpeo.csv','irs'),('state-registries.csv','registry')]:
        recs += load(fn, st)
    excluded, kept = [], []
    expanded = []
    for r in recs:  # split group filings ("X I, Inc., X II, Inc., ...") into separate legal entities
        nm = r['name']
        if len(nm) > 60 and not NOISE_RE.search(nm) and re.search(r'(Inc\.?|LLC\.?|Corp\.?|L\.P\.?),\s*[A-Za-z]', nm):
            parts = [p.strip() for p in re.split(r'(?<=Inc\.)\s*,\s*|(?<=Inc)\s*,\s*|(?<=LLC)\s*,\s*|(?<=LLC\.)\s*,\s*|(?<=Corp\.)\s*,\s*|(?<=Corp)\s*,\s*', nm) if p.strip()]
            for p in parts:
                q = dict(r); q['name'] = p; expanded.append(q)
        else: expanded.append(r)
    recs = expanded
    for r in recs:
        nm = r['name']; k = spaced(nm)
        why = ''
        if NOISE_RE.search(nm) or len(nm) > 120: why = 'page boilerplate / parse artifact'
        elif ADDR_RE.match(nm): why = 'street address parsed as name'
        elif not k or (set(k.split()) <= GENERIC_ONLY and len(k.split()) <= 2): why = 'truncated generic fragment (group-filing parse artifact)'
        if why:
            excluded.append((nm, r['stype'], r['rstate'], why)); continue
        kept.append(r)
    recs = kept

    # --- clustering ---
    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb: parent[rb] = ra
    alias_labels = {}
    for r in recs:
        s = spaced(r['name']); rawlow = r['name'].lower()
        # also allow match on dba text
        cands = [s]
        if r['dba']: cands.append(spaced(r['dba']))
        mm = re.split(r'\s(?:d/b/a|dba|a/k/a|aka|f/k/a|fka)\s', r['name'], flags=re.I)
        if len(mm) > 1: cands.append(spaced(mm[1]))
        label = None
        for b, pats, note in ALIASES:
            if any(p.search(c) for p in pats for c in cands if c): label = b; break
        r['alias'] = label
        r['key'] = 'A:' + label if label else 'G:' + generic_key(r['name'])
        r['dom'] = domain(r['website'])
        find(r['key'])
    dom_keys = collections.defaultdict(set)
    for r in recs:
        if r['dom']: dom_keys[r['dom']].add(r['key'])
    for d, ks in dom_keys.items():
        ks = sorted(ks)
        for k in ks[1:]: union(ks[0], k)
    clusters = collections.defaultdict(list)
    for r in recs: clusters[find(r['key'])].append(r)

    SRC_PRI = {'top36':0,'napeo':1,'esac':2,'irs':3,'registry':4}
    rows = []; cluster_members = {}
    for cid, mem in clusters.items():
        labels = sorted({m['alias'] for m in mem if m['alias']})
        types = {m['stype'] for m in mem}
        # display name
        if labels:
            brand = labels[0]
        else:
            cnt = collections.Counter()
            for m in mem:
                d = clean_display(m['name'])
                cnt[(SRC_PRI[m['stype']] if m['stype'] != 'registry' else 4, m['name'].isupper(), d)] += 1
            best = sorted(cnt.items(), key=lambda kv: (kv[0][0], kv[0][1], -kv[1], len(kv[0][2])))[0][0][2]
            brand = best
        notes = []
        if len(labels) > 1: notes.append('ALIAS CONFLICT merged via domain: ' + ' + '.join(labels))
        for b, pats, note in ALIASES:
            if b in labels and note: notes.append(note)
        # legal entities
        legal = {}
        for m in mem:
            kk = ' '.join(toks(m['name']))
            legal.setdefault(kk, m['name'])
        lpri = lambda n: n[0]
        ex = sorted(legal.items(), key=lambda kv: kv[0])
        irs_first = [v for k, v in ex if any(mm['stype'] == 'irs' and ' '.join(toks(mm['name'])) == k for mm in mem)]
        examples = (irs_first + [v for k, v in ex if v not in irs_first])[:3]
        # sources
        by = lambda t: [m for m in mem if m['stype'] == t]
        top, nap, esa, irs, reg = by('top36'), by('napeo'), by('esac'), by('irs'), by('registry')
        # websites
        wcount = collections.Counter()
        for m in sorted(mem, key=lambda m: SRC_PRI[m['stype']]):
            if m['website'].startswith('http'):
                wcount[m['website'].rstrip('/')] += 1 + (5 if m['stype'] in ('top36','napeo') else 0)
        website = wcount.most_common(1)[0][0] if wcount else ''
        # hq
        hq_city = hq_state = ''; hq_src = ''
        for m in top:
            st = m['hq_state'].split(' ')[0]
            if st in STATES: hq_state = st; hq_city = re.sub(r'\s*\(confirm\)', '', m['hq_city']).strip(); hq_src = 'top36'; break
        if not hq_state and irs:
            c = collections.Counter((m['hq_city'], m['hq_state']) for m in irs if m['hq_state'] in STATES)
            if c: (hq_city, hq_state), _ = c.most_common(1)[0]; hq_src = 'irs'
        if not hq_state and reg:
            c = collections.Counter((m['hq_city'], m['hq_state']) for m in reg if m['hq_state'] in STATES)
            if c: (hq_city, hq_state), _ = c.most_common(1)[0]; hq_src = 'registry'
        if not hq_state and esa:
            for m in esa:
                if m['hq_state'] in STATES: hq_state, hq_city, hq_src = m['hq_state'], m['hq_city'], 'esac'; break
        if not hq_state and nap:
            for m in nap:
                if m['hq_state'] in STATES and m['hq_state'] not in ('AL','AK'): hq_state, hq_city, hq_src = m['hq_state'], m['hq_city'], 'napeo'; break
        if hq_src in ('esac','napeo','registry') and hq_state: notes.append('HQ from %s (confirm)' % hq_src)
        if not hq_state: notes.append('HQ unknown')
        # states
        licensed = sorted({m['rstate'] for m in reg if m['rstate']})
        served = set()
        for m in top + nap + esa: served |= parse_states(m['states_served'])
        served_txt = 'ALL' if 'ALL' in served else ' '.join(sorted(served))
        nserved = 50 if 'ALL' in served else len(served)
        # size
        sizes = '; '.join(dict.fromkeys(m['size_signal'] for m in top + nap + esa if m['size_signal']))
        wse = max([parse_wse(m['size_signal']) for m in top + nap + esa] + [0])
        # sources & flags
        n_strong = sum(1 for x in (top, nap, esa, irs) if x)
        srcs = []
        if top: srcs.append('Top-36 (HR Stacks/PEO Consulting Partners)')
        if nap: srcs.append('NAPEO Find a PEO')
        if esa: srcs.append('ESAC accredited')
        if irs: srcs.append('IRS CPEO list')
        for st in licensed: srcs.append(st + ' registry')
        if top or n_strong + (1 if reg else 0) >= 2: conf = 'high'
        elif n_strong == 1: conf = 'medium'
        else: conf = 'low'
        if conf == 'low':
            if licensed and all(s in STALE_STATES for s in licensed):
                notes.append('STALE registry only (%s); confirm still operating' % ', '.join(STALE_STATES[s] for s in licensed))
            codes = [re.search(r'license ([A-Z]{2})\d', m['notes']).group(1) for m in reg if m['rstate'] == 'FL' and re.search(r'license ([A-Z]{2})\d', m['notes'])]
            if codes and set(codes) <= {'DM','DS','DL'} and licensed == ['FL']:
                notes.append('FL de minimis code only (%s); may be staffing/de minimis, not a full PEO (confirm)' % '/'.join(sorted(set(codes))))
            elif codes and set(codes) == {'GM'} and licensed == ['FL']:
                notes.append('FL group-leasing MEMBER license only; likely an affiliate of another PEO group (confirm)')
            if licensed == ['MO']: notes.append('MO list abbreviated/partial (confirm)')
            if licensed == ['UT']: notes.append('UT list names only, 07/2025')
            if any(NONPEO_RE.search(m['name']) for m in mem): notes.append('Name looks like a non-PEO entity (health/insurance/hospitality); FL group-member artifact likely (confirm)')
        if reg and any('de minimis' in m['notes'].lower() for m in reg if m['rstate'] != 'FL'): notes.append('de minimis noted in registry')
        tx = [m for m in reg if m['rstate'] == 'TX']
        if tx:
            exp = [datetime.datetime.strptime(re.search(r'exp (\d\d/\d\d/\d{4})', m['notes']).group(1), '%m/%d/%Y').date() for m in tx if re.search(r'exp (\d\d/\d\d/\d{4})', m['notes'])]
            if exp and all(d < TODAY for d in exp): notes.append('All TX licenses past expiry date shown (confirm renewal)')
        if any(m['rstate'] == 'NY' for m in reg) and not (nap or esa or irs or top) and licensed == ['NY']: pass
        if irs: notes.append('IRS CPEO')
        if top: notes.append('Top-36 size ranking source')
        # tier
        nstates = max(nserved, len(licensed))
        flagged_non = any('non-PEO' in n or 'de minimis code only' in n for n in notes)
        known = any(l in KNOWN_LARGE for l in labels)
        if top or known or ((nap or esa or irs) and nstates >= 10): tier = 'A'
        elif nap or esa or irs: tier = 'B'
        else: tier = 'C'
        rows.append(dict(brand=brand, legal_entities_count=len(legal), example_legal_names=' | '.join(examples), hq_city=hq_city, hq_state=hq_state,
            website=website, states_licensed=' '.join(licensed), states_served=served_txt, size_signal=sizes, wse_estimate=wse or '',
            in_top36='Y' if top else '', napeo_member='Y' if nap else '', esac='Y' if esa else '', irs_cpeo='Y' if irs else '',
            sources='; '.join(srcs), confidence=conf, tier=tier, notes='; '.join(dict.fromkeys(notes)),
            _n=nstates, _mem=len(mem)))
        cluster_members[brand] = mem
    # unique brand names: disambiguate duplicates
    seen = collections.Counter(r['brand'].lower() for r in rows)
    for r in rows:
        if seen[r['brand'].lower()] > 1:
            r['brand'] = '%s (%s)' % (r['brand'], r['hq_state'] or 'unk'); r['notes'] = (r['notes'] + '; duplicate display name, kept as separate entities').strip('; ')
    cols = ['brand','legal_entities_count','example_legal_names','hq_city','hq_state','website','states_licensed','states_served','size_signal','wse_estimate','in_top36','napeo_member','esac','irs_cpeo','sources','confidence','tier','notes']
    tord = {'A':0,'B':1,'C':2}
    rows.sort(key=lambda r: (tord[r['tier']], -(r['wse_estimate'] or 0), -r['_n'], r['brand'].lower()))
    with open(os.path.join(HERE, 'peo-master.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
    with open(os.path.join(HERE, 'peo-excluded.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['name_as_parsed','source_type','registry_state','reason'])
        for e in sorted(set(excluded)): w.writerow(e)
    write_readme(rows, cluster_members, recs, excluded, len(excluded))

# manual spot-check verdicts, keyed by brand (filled after reviewing the printed sample)
VERDICTS = {
 'ADP TotalSource': 'Yes. Directory brand plus IRS numbered entities (CO/DE/FL/MI/NH) all ADP.',
 'Lightsource HR': 'Probably. NAPEO "Lightsource HR" vs registry "Lightsource PEO"; same stem, plausibly one company. Confirm.',
 'Stratus HR': 'Yes. Stratus HR / Stratus PEO / stratus.hr; matches Top-36 Utah Stratus HR.',
 'Abel HR': 'Yes. Abel HR II/III/IV and Abel HR Inc are IRS siblings on abelhr.com.',
 'T&T Staff Management': 'Yes. "T&T" vs "T & T" spacing only; correctly NOT merged with unrelated "Staff Management" (GA/IL).',
 'Landrum HR': 'Yes. Landrum / LandrumHR / Landrum Professional Employer Services share landrumhr.com.',
 'OneSource Employee Management': 'Yes. One Source / OneSource spacing variants; correctly separate from "OneSource Business Solutions" (GA).',
 'SWBC PEO': 'Yes. SWBC PEO and SWBC Professional Employer Services I-III (TX).',
 'ESI (eEmployers Solutions, Inc.)': 'Yes. ESI is the NAPEO abbreviation of eEmployers Solutions.',
 'Avitus Group': 'Yes. Avitus vs Avitus Group (Montana Top-36).',
 'Questco': 'Yes. Questco HR / Companies / Holdings are the same group (Top-36 Questco).',
 'Rippling PEO': 'Yes. Rippling PEO 1, Inc. and group entities.',
 'The Employer Advantage': 'Yes. With and without "The"; same company (MO, employeradvantage.com).',
 'TriNet': 'Mostly. TriNet HR I-XI entities correct; SOI 23 of FL and AmLease attached from group-filing text only, confirm.',
 'AlphaStaff': 'Mostly. AlphaStaff / Alpha Staff Systems correct; "Alpha FLA/NJ1/NY/NSPEO/ASO" assumed AlphaStaff sub-entities, confirm.',
}

def size_rank(r):
    return (-(r['wse_estimate'] or 0), 0 if r['in_top36'] else 1, -r['legal_entities_count'], -r['_n'])

def write_readme(rows, members, recs, excluded, nex):
    N = len(rows)
    tc = collections.Counter(r['tier'] for r in rows); cc = collections.Counter(r['confidence'] for r in rows)
    strong = [r for r in rows if r['in_top36'] or r['napeo_member'] or r['esac'] or r['irs_cpeo']]
    withreg = [r for r in rows if r['states_licensed']]
    ranked = sorted(rows, key=size_rank)[:50]
    random.seed(20261205)
    multi = sorted([b for b, m in members.items() if len({clean_display(x['name']).lower() for x in m}) > 1])
    sample = random.sample(multi, 15)
    byname = {r['brand']: r for r in rows}
    L = []
    L.append('# National PEO master list (brand level)\n')
    L.append('Built %s by `build_master.py` from `raw/` inputs. Nothing sent, deployed, or committed. Organization-level data only.\n' % TODAY)
    L.append('## Files\n\n- `peo-master.csv`: one row per PEO brand (%d rows).\n- `peo-excluded.csv`: %d registry/directory rows dropped as parse artifacts (page boilerplate, street addresses, truncated fragments); logged, not silently dropped.\n- `build_master.py`: the reproducible build.\n' % (N, nex))
    L.append('## Method\n')
    L.append('1. Load five inputs: Top-36 (`top-peos.csv`), NAPEO directory (205), ESAC (40), IRS CPEO (122 legal entities), 13 state registries (3,643 rows).\n'
             '2. Normalize each name: lowercase, strip punctuation, drop LLC/Inc/Corp/LP/Ltd/"the", cut at d/b/a, then strip trailing roman numerals, numbers (1A, 2B), trailing safe state codes ("FL", "GA"), and "of <state>".\n'
             '3. Brand assignment: a hand-curated alias map (ADP TotalSource, Insperity/Administaff, TriNet, Paychex+Oasis, Justworks, Vensure+Emplicity, ExtensisHR, Engage/S2 HR/Fusion, G&A, CoAdvantage/PrimePay, Sequoia One, AlphaStaff, Questco, Helpside+High Road, BBSI, Rippling, Deel, DecisionHR, Abel HR, Resourcing Edge/OneDigital/AdaptiveHR, GMS, Landrum, LBMC, Nextep, FrankCrum, PrestigePEO/Pathgoal/Stafflink, SWBC, Spirit HR, Alcott, Gusto, Niural) is checked first. Otherwise a generic key (normalized, spaces removed, trailing hr/peo/human/resources/group/holdings/companies stripped when 4+ chars remain) clusters the rest.\n'
             '4. Website registrable domain is a strong key: any two keys sharing a domain are merged (e.g. S2 HR entities on engagepeo.com; OnePoint HRO and HR Resourcing on onepointhro.com). BAD_DOMAINS (napeo.org, esac.org) are ignored.\n'
             '5. Per brand: HQ priority is Top-36, then IRS address, then registry majority, then ESAC, then NAPEO. NAPEO `hq_state` values AL/AK are ignored because they are an artifact (36 AL, 23 AK, mostly the first-alphabetical state served). `states_licensed` = registry states where any entity appears; `states_served` = union of Top-36/NAPEO/ESAC (ALL = nationwide). `wse_estimate` is parsed from published WSE text only (Top-36); nothing invented.\n'
             '6. Tier: A = in Top-36, or curated large brand, or NAPEO/ESAC/CPEO with 10+ states (served or licensed); B = NAPEO/ESAC/CPEO otherwise; C = registry-only.\n'
             '7. Confidence: high = Top-36, or 2+ independent source types (Top-36, NAPEO, ESAC, IRS, a state registry); medium = exactly one of NAPEO/ESAC/IRS and no registry hit; low = registry-only (flags: stale CT 2023 / OK 2019 / SC 2022 lists, FL de minimis DM/DS/DL codes, FL group-member-only licenses, MO partial list, health/hospitality names that look like non-PEO group members, TX licenses all past expiry).\n')
    L.append('## Counts\n')
    L.append('- Unique brands: **%d** (from %d usable source rows; %d rows excluded as artifacts).\n' % (N, len(recs), nex))
    L.append('- By tier: A %d, B %d, C %d.\n- By confidence: high %d, medium %d, low %d.\n' % (tc['A'], tc['B'], tc['C'], cc['high'], cc['medium'], cc['low']))
    L.append('- Brands with at least one non-registry source (Top-36, NAPEO, ESAC, or IRS): %d. Brands appearing in at least one state registry: %d.\n' % (len(strong), len(withreg)))
    L.append('- Source flags: Top-36 %d, NAPEO %d, ESAC %d, IRS CPEO %d brands.\n' % tuple(sum(1 for r in rows if r[k]) for k in ('in_top36','napeo_member','esac','irs_cpeo')))
    L.append('\n### Comparison with NAPEO\'s ~%d\n' % NAPEO_TOTAL)
    ab = tc['A'] + tc['B']; hi = cc['high'] + cc['medium']
    c_rows = [r for r in rows if r['tier'] == 'C']
    c_multi = sum(1 for r in c_rows if len(r['states_licensed'].split()) >= 2)
    FLAG = r'STALE|de minimis code|MEMBER license|non-PEO|past expiry'
    c_clean = sum(1 for r in c_rows if len(r['states_licensed'].split()) >= 2 and not re.search(FLAG, r['notes']))
    c_flag = sum(1 for r in c_rows if re.search(FLAG, r['notes']))
    L.append('NAPEO counts %d PEOs nationally (2026 Footprint; a PEO needs a current public web presence offering PEO/co-employment). This list has %d brands (%.1fx). Directory/IRS/Top-36 backed brands (tiers A+B) number %d, well below 502 because NAPEO lists only %d members, ESAC %d accredited, and CPEO %d legal entities; the other ~260 NAPEO-counted PEOs are non-members found only through state licensing. Tier C holds %d registry-only brands. Of those, %d are licensed in 2+ state lists (%d with no flag at all), which are the most likely real, active PEOs; %d carry a stale-list, de-minimis, group-member, non-PEO-name, or expired-license flag and should be verified before outreach. The remainder are single-state registry hits, many being numbered or affiliated entities not tied to a parent. Net: the realistic real-PEO count sits between A+B (%d) and the full %d; the 2+-state tier C subset plus A+B (%d) is the closest defensible match to NAPEO\'s 502, and the residual gap is mostly small single-state PEOs without a web presence (excluded by NAPEO\'s definition) plus unlisted-state PEOs missing from our inputs.\n' % (NAPEO_TOTAL, N, N / NAPEO_TOTAL, ab, 205, 40, 122, tc['C'], c_multi, c_clean, c_flag, ab, N, ab + c_multi))
    L.append('## Top 50 by size signal\n')
    L.append('Ranked by published WSE estimate (only Top-36 publishes any), then Top-36 membership, then number of legal entities. Brands without a published WSE count (e.g. Paychex, Justworks, Rippling) are therefore ranked below those with one; this is a published-data ranking, not a market-share claim.\n')
    L.append('| # | Brand | WSE est. | Entities | HQ | Tier | Size signal |\n|---|---|---|---|---|---|---|')
    for i, r in enumerate(ranked, 1):
        L.append('| %d | %s | %s | %d | %s | %s | %s |' % (i, r['brand'], ('{:,}'.format(r['wse_estimate']) if r['wse_estimate'] else ''), r['legal_entities_count'], ', '.join(x for x in (r['hq_city'], r['hq_state']) if x), r['tier'], r['size_signal'].replace('|', '/')[:90]))
    L.append('\n## Texas list (TDLR active licenses, plus brands licensed in TX elsewhere)\n')
    L.append('Brands with at least one TX TDLR license (regular or limited). "Past expiry" = every TX license shows an expiry date before %s even though the file lists active licenses (confirm). HQ is the license business address state.\n' % TODAY)
    L.append('| Brand | TX licenses | Limited | HQ | Tier | Conf | Flag |\n|---|---|---|---|---|---|---|')
    txrows = []
    for r in rows:
        tx = [m for m in members[r['brand']] if m['stype'] == 'registry' and m['rstate'] == 'TX'] if r['brand'] in members else []
        if not tx: continue
        lim = sum(1 for m in tx if 'Limited' in m['notes'])
        txrows.append((r, len({' '.join(toks(m['name'])) for m in tx}), lim))
    for r, n, lim in sorted(txrows, key=lambda t: (t[0]['tier'], t[0]['brand'].lower())):
        L.append('| %s | %d | %d | %s | %s | %s | %s |' % (r['brand'], n, lim, r['hq_state'], r['tier'], r['confidence'], 'past expiry' if 'past expiry' in r['notes'] else ''))
    L.append('\n%d Texas-licensed brands.\n' % len(txrows))
    L.append('## Spot-check of 15 random merges\n')
    L.append('Seeded sample (seed 20261205) of multi-entity brands; verdicts are my manual review of the member names.\n')
    L.append('| Brand | Members (normalized, up to 6) | Looks right? |\n|---|---|---|')
    for b in sample:
        mem = members[b]
        nm = list(dict.fromkeys(clean_display(m['name']) + ' [' + (m['rstate'] or m['stype']) + ']' for m in mem))[:6]
        L.append('| %s | %s | %s |' % (b, '; '.join(nm), VERDICTS.get(b, 'not reviewed')))
    L.append('\n## Known gaps\n')
    L.append('- 13 of ~30 licensing/registering states have public bulk lists; AR, MI, ND, TN, WA, ME and others need NAIC SBS single-name lookups. PEOs licensed only in unlisted states and absent from NAPEO/ESAC/IRS are missing.\n'
             '- Stale lists: CT 2023-09, OK 2019-06, SC 2022-07; MO list is abbreviated and names-only; UT/MT/KY are names only (no city/website).\n'
             '- Group filings in CT/SC/MO were truncated at source; entity counts for those brands are floors.\n'
             '- Generic-key merging can still miss affiliates with unrelated names (e.g. acquired brands) and can occasionally over-merge short names; alias map covers the large groups only. Vensure\'s 100+ acquired brands are mostly NOT merged because no input source names them.\n'
             '- Only Top-36 publishes size; most brands have no WSE figure. NAPEO/ESAC `states_served` and `hq_state` are partly unreliable (HQ AL/AK artifact, ESAC "first office listed").\n'
             '- No website for most registry-only brands; contacts are not collected here.\n'
             '- International/global-employment entries in NAPEO (e.g. no HQ state, EOR providers) are kept and flagged by missing HQ.\n')
    L.append('## How to rerun\n\n```\ncd /Users/thomasmundheim/Development/LDRGLPRx\npython3 -I docs/launch/at-work-b2b/peo/build_master.py\n```\n\nRewrites `peo-master.csv`, `peo-excluded.csv`, and this README. To add an alias, append to `ALIASES` in the script. To refresh inputs, replace the CSVs in `raw/` (same 12-column format).\n')
    with open(os.path.join(HERE, 'README.md'), 'w', encoding='utf-8') as f: f.write('\n'.join(L))
    print('brands', N, dict(tc), dict(cc), 'excluded', nex)
    print('SAMPLE', sample)

if __name__ == '__main__':
    main()
