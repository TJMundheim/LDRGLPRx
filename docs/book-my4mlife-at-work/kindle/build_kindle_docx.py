#!/usr/bin/env python3
"""Kindle .docx for My4MLife Wellness at Work, via the flagship generator (docs/book/build_ebook_docx.py).

Works on a temporary copy of ../draft/_MASTER.md (never edits it): uses the generic (non-company) front page,
swaps the 18-week write-in Logbook for a short "Your Logbook" chapter, fixes print-only phrasing, unwraps/strips
HTML the generator cannot render, rasterizes the three Part-opener SVGs (from ../render.py) to PNGs in ./art and
inserts them, and builds a linked Contents page. Also writes kindle-edition-changes.md (before -> after).

Usage: python3 build_kindle_docx.py            # employer master -> wellness-at-work-kindle-v1.docx
       python3 build_kindle_docx.py --master draft/_MASTER-amazon.md   # retail master -> wellness-at-work-kindle-amazon-v1.docx
                                                                       #   (+ kindle-edition-changes-amazon.md)
"""
import argparse, importlib.util, pathlib, re, tempfile, html, types
import docx
from docx.shared import Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
GEN = ROOT.parent / 'book' / 'build_ebook_docx.py'
ap = argparse.ArgumentParser()
ap.add_argument('--master', default='draft/_MASTER.md', help='master markdown, relative to the book folder')
ap.add_argument('-o', '--out', default=None)
args = ap.parse_args()
AMZ = 'amazon' in pathlib.Path(args.master).stem.lower()   # retail master: no company page, no company code/link
if args.out is None:
    args.out = str(HERE / ('wellness-at-work-kindle-amazon-v1.docx' if AMZ else 'wellness-at-work-kindle-v1.docx'))
CHANGES_FILE = HERE / ('kindle-edition-changes-amazon.md' if AMZ else 'kindle-edition-changes.md')
MASTER_NAME = pathlib.Path(args.master).as_posix()

t = (ROOT / args.master).read_text(encoding='utf-8')
changes = []   # (label, before, after)

def sub(label, before, after, count=1):
    global t
    assert t.count(before) == count, f'{label}: expected {count} match(es), found {t.count(before)}: {before[:60]!r}'
    t = t.replace(before, after)
    changes.append((label, before, after))

# --- 0. Title + generic (non-company) edition, same rule render.py --generic uses ----------------------------
TITLE = re.match(r'\s*<!--\s*BOOK_TITLE:\s*(.+?)\s*-->', t).group(1)
t = t.replace('{{TITLE}}', TITLE)
t = re.sub(r'<!-- COMPANY -->.*?<!-- /COMPANY -->\n?', '', t, flags=re.S)
t = re.sub(r'<!-- GENERIC:\s*(.*?)\s*-->', r'\1', t, flags=re.S)
if not AMZ: changes.append(('Company page (per-company box: name, QR code, sign-up link, and the "To start: point your camera at the code above" paragraph)',
                '[ COMPANY NAME ] / [ QR CODE ] / [ SIGN-UP LINK ] box + "**To start:** point your phone\'s camera at the code above, or type the link printed under it..."',
                'Generic edition (as in the welcome PDF): box and "To start" paragraph removed; the "Already signed up?" paragraph kept'))

# --- 1. Front matter ---------------------------------------------------------------------------------------
title_idx = t.index(f'# {TITLE} {{: #title-page }}')
head = t[:title_idx]
if AMZ:
    company_note = ''
else:
    cp0 = head.index('### Your company is giving you this.')
    cp1 = head.index('</div>', cp0)
    company_note = head[cp0:cp1].strip().replace('### ', '# ', 1) + '\n\n'
t = t[title_idx:]
if not AMZ: changes.append(('Front matter: company page moved', 'Company page ("Your company is giving you this.") printed before the title page',
                'Moved to its own short chapter after the copyright page (the generator treats the first heading as the book title)'))

sub('Title page: tagline', '*With the 18-week Logbook*', '*With the Logbook*')
t = t.replace('<div style="page-break-before: always;"></div>\n\n', '')
t = t.replace('<div class="copyright" markdown="1">\n\n', '')
sub('Copyright page: print-only line dropped', '\nFirst Edition, 2026\n\n10 9 8 7 6 5 4 3 2 1\n\n</div>\n\n',
    '\nFirst Edition, 2026\n\n' + company_note)
changes[-1] = ('Copyright page: print-only line dropped ("10 9 8 7 6 5 4 3 2 1" printer\'s key)', '10 9 8 7 6 5 4 3 2 1', '(removed)')
if not AMZ:
    sub('Copyright page: free-distribution sentence',
        'This book is given free to employees of companies that offer My4MLife at Work. No part of it',
        'No part of it')

# Contents list -> rebuilt as a linked list after the build
c0 = t.index('# Contents {: #contents }'); c1 = t.index('# How This Book Works With the App')
changes.append(('Contents', 'Plain bulleted list with escaped numbers ("1\\. The Idea") and the print "18-Week Logbook" entry',
                'Rebuilt after the build as a linked Contents (every chapter heading, with "Your Logbook")'))
t = t[:c0] + '# Contents\n\n' + t[c1:]

# --- 2. Print-only phrasing ----------------------------------------------------------------------------------
sub('How It Works: Logbook description',
    'plus a page in the Logbook at the back to fill in.', 'plus the Logbook chapter near the back.')
sub('How It Works: which chapter',
    'The Logbook page for each week tells you which chapter goes with it.',
    'The *In the app* line at the end of each chapter tells you which week it goes with.')
sub('How It Works: schedule table', 'called "Your Day, Your Shift," at the back.', 'called "Your Day, Your Shift," near the end of this book.')
sub('How to keep score',
    'Or use a pen and the Logbook at the back of this book. Use whichever',
    'Or use a pen and a notebook. Use whichever')
if AMZ:
    sub('Chapter 1: Tonight\'s count', 'Go to my4mlife.com/work/book and take the free MindSpan check.',
        'Open the My4MLife app (start at my4mlife.com/work/book) and take the free MindSpan check.')
else:
    sub('Chapter 1: Tonight\'s count',
        'Use the code on the first page of this book and take the MindSpan assessment.',
        'Open the My4MLife app and take the MindSpan assessment.')
sub('Chapter 2: write it down',
    'Then write it down, on the Starting Line page of the Logbook at the back of this book:\n\n*I am doing this for: ______________.*',
    'Then write it down, on a page you\'ll keep, or in a notes app on your phone. Start with the name:\n\n*I am doing this for: (the name).*')
sub('Chapter 2: Tonight\'s count',
    'on the Starting Line page of the Logbook.', 'on a page you\'ll keep.')
sub('Chapter 3: Your Calm Switch pointer', 'at the back of the book, has eight more', 'later in this book, has eight more')
sub('Chapter 11: chair stand', 'Write that number in the Logbook. It\'s your starting line.', 'Write that number down. It\'s your starting line.')
sub('Chapter 15: blood pressure', 'Write what you find in the Logbook.', 'Write what you find down.')
sub('Chapter 16: One last thing',
    'Turn back to the Starting Line page in the Logbook. Read the name you wrote. Read your four sentences out loud.',
    'Turn back to the name you wrote in Chapter 2. Read your four sentences out loud.')
sub('The Counts on One Page', 'Photograph it. Pin it up at your desk. Stick it on the refrigerator.',
    'Screenshot it. Print it and pin it up at your desk. Stick it on the refrigerator.')
sub('FAQ: privacy', 'Your Logbook is paper. Nobody sees it unless you show them.',
    'Your Logbook is yours. Nobody sees it unless you show them.')
if not AMZ:
    sub('Pass It On: company code', 'They can join with the same company code at the front of this book.',
        'They can join with the same company link you used.')
sub('Pass It On: hand this copy on',
    "- **Hand this copy on** when you're done. By week 18 you'll have the counts memorized. Keep the Logbook pages, if you like, and pass the rest along.",
    "- **Tell someone about this book** when you're done. By week 18 you'll have the counts memorized.")
if not AMZ:
    sub('Pass It On: more copies', 'Your company can ask for more copies by writing to **support@my4mlife.com**.\n\n', '')

# --- 3. The 18-week Logbook -> short chapter -------------------------------------------------------------------
a = t.index('# The 18-Week Logbook')
b = t.index('# Questions People Ask at Work')
old_log = t[a:b]
new_log = """# Your Logbook

You could track this program on a sticky note. It's one yes-or-no question a day. But eighteen weeks of sticky notes blow away, and a trend you can *see* is one of the strongest motivators there is. So keep a Logbook.

In the paperback, the full 18-week Logbook is printed in the book: a page for every week, to fill in with a pen. On Kindle, track the same daily counts in the My4MLife app, which matches this book week by week: the same week title, the same move, the same aim. You can """ + ('start the app at my4mlife.com/work/book' if AMZ else 'find the app at my4mlife.com/work') + """. Log your counts under **My counts**, or just **tell the app**. If you'd like the full printed Logbook, pick up the paperback.

Four rules before Week 1:

1. **Log tonight's counts tonight.** Thirty seconds, at the same time every evening.
2. **A shrunk day still counts.** A five-minute walk and slow-chewed meals on a sick day? Check the box. The streak measures showing up.
3. **Rows appear when the app adds them.** The 3-hour rule joins in week 6. Strength snacks join in week 3. Your step and overnight goals climb when the app's do.
4. **This is private.** Nobody at work sees your Logbook unless you show them.

## Before Week 1: Your Starting Line

Note these once, honestly, on paper or in your phone. You'll love this list in eighteen weeks.

- The date, and when your workday starts
- Your first MindSpan Score
- Steps yesterday (check your phone)
- Your usual hours, last bite to first
- Mornings outside, last week
- Nights of 7+ hours, last week
- Your energy at 3 p.m., 1 to 10
- Your weight (optional)

## After Week 18: Your Finish Line

Look at the same list again. Add your 30-second chair stand from week 15. Then compare: MindSpan Score, steps per day, hours from last bite to first, mornings outside per week, nights of 7+ hours per week, and your energy at 3 p.m.

From here, the app gives you one new step every week, all year. Keep the walk. Keep the 32. Retake MindSpan every quarter.

"""
t = t[:a] + new_log + t[b:]
changes.append(('"The 18-Week Logbook" chapter (Starting Line page, Weeks 1-18 with daily tables, win/hardest-moment lines and daily notes, Finish Line page)',
                f'(~{len(old_log.split())} words of write-in tables and blank lines; opened with: "...So the rest of this book is your Logbook. Each week below matches the app... Four rules before Week 1: ..." then the pages)',
                new_log.strip()))

# --- 4. Part-opener art markers -> placeholders replaced by PNGs after the build ---------------------------------
for n in ('walk-coffee', 'lunch-table', 'walk-meeting'):
    sub(f'Part-opener art [ART: {n}]', f'[ART: {n}]', f'@@IMG-{n}@@')
    changes[-1] = (changes[-1][0], f'[ART: {n}] (inline SVG in the print build)', f'PNG image art/{n}.png (rasterized from the same SVG in render.py), inserted as a centered inline image')

# --- 5. Generator clean-up (formatting only, no wording) -------------------------------------------------------
t = re.sub(r'<!--.*?-->\n?', '', t, flags=re.S)
t = re.sub(r'<div[^>]*>\n\n?', '', t)      # box / shift-table / closing wrappers
t = re.sub(r'</div>\n\n?', '', t)
t = re.sub(r'[ \t]*\{:[^}]*\}', '', t)        # kramdown attribute lists
def li(m):
    s = m.group(1)
    s = re.sub(r'</?strong>', '**', s); s = re.sub(r'</?em>', '*', s)
    return '1. ' + html.unescape(s)
t = re.sub(r'<ol class="sources">\s*', '', t)
t = re.sub(r'<li>(.*?)</li>\n?', lambda m: li(m) + '\n', t)
t = t.replace('</ol>\n', '')
t = re.sub(r'\[((?:my4mlife\.com)[^\]]*)\]\(https?://[^)]+\)', r'\1', t)
t = t.replace('&nbsp;', ' ')
t = re.sub(r'\n{3,}', '\n\n', t)
bad = re.search(r'</?(div|p|ol|li|strong|em)\b|<!--|\{\.|\{:|\[ART:|_{4,}', t)
assert not bad, bad.group(0) + t[max(0, bad.start()-80):bad.end()+40]

# --- 6. Rasterize the SVGs from render.py ------------------------------------------------------------------------
import fitz
src = (ROOT / 'render.py').read_text(encoding='utf-8')
seg = src[src.index('if args.bw:'):src.index('ART = {')] + "ART = {'walk-coffee': art_walk_coffee, 'lunch-table': art_lunch_table, 'walk-meeting': art_walk_meeting}\n"
ns = {'args': types.SimpleNamespace(bw=False), 're': re, 'html': html}
exec(seg, ns)
ART_DIR = HERE / 'art'; ART_DIR.mkdir(exist_ok=True)
ALT = {}
for name, fn in ns['ART'].items():
    svg = re.search(r'<svg.*</svg>', fn(), re.S).group(0)
    ALT[name] = re.search(r'aria-label="([^"]+)"', svg).group(1)
    page = fitz.open(stream=svg.encode(), filetype='svg')[0]
    zoom = 1200 / page.rect.width
    page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False).save(str(ART_DIR / f'{name}.png'))

# --- 7. Build, then post-process --------------------------------------------------------------------------------------
spec = importlib.util.spec_from_file_location('gen', GEN)
gen = importlib.util.module_from_spec(spec); spec.loader.exec_module(gen)
with tempfile.TemporaryDirectory() as d:
    srcmd = pathlib.Path(d) / 'clean.md'
    srcmd.write_text(t, encoding='utf-8')
    gen.build(str(srcmd), args.out)

D = docx.Document(args.out)
# images
for p in D.paragraphs:
    m = re.fullmatch(r'@@IMG-([a-z-]+)@@', p.text.strip())
    if m:
        name = m.group(1)
        for r in list(p.runs):
            r._r.getparent().remove(r._r)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shape = p.add_run().add_picture(str(ART_DIR / f'{name}.png'), width=Inches(6))
        shape._inline.docPr.set('descr', ALT[name])
        shape._inline.docPr.set('title', ALT[name])
# page break before the copyright page
for p in D.paragraphs:
    if p.text.startswith(TITLE + ':'):
        p.paragraph_format.page_break_before = True
        break
# linked Contents: bookmark every Heading 1 after "Contents", then list them as internal links
h1s = [p for p in D.paragraphs if p.style.name == 'Heading 1']
ci = next(i for i, p in enumerate(h1s) if p.text.strip() == 'Contents')
anchor = h1s[ci]
entries = []
for k, h in enumerate(h1s[ci + 1:], 1):
    name = f'toc_{k}'
    bs = OxmlElement('w:bookmarkStart'); bs.set(qn('w:id'), str(k)); bs.set(qn('w:name'), name)
    be = OxmlElement('w:bookmarkEnd'); be.set(qn('w:id'), str(k))
    h._p.insert(1 if h._p.pPr is not None else 0, bs); h._p.append(be)
    entries.append((name, h.text.strip()))
prev = anchor._p
for name, text in entries:
    para = D.add_paragraph(style='Normal')
    hl = OxmlElement('w:hyperlink'); hl.set(qn('w:anchor'), name); hl.set(qn('w:history'), '1')
    r = OxmlElement('w:r'); tx = OxmlElement('w:t'); tx.text = text; tx.set(qn('xml:space'), 'preserve')
    r.append(tx); hl.append(r); para._p.append(hl)
    prev.addnext(para._p); prev = para._p
D.save(args.out)

with open(CHANGES_FILE, 'w', encoding='utf-8') as f:
    f.write('# My4MLife Wellness at Work, Kindle edition: changes from the print manuscript (v1)\n\n'
            f'Everything else is word-for-word identical to `docs/book-my4mlife-at-work/{MASTER_NAME}`. '
            'Generated by `build_kindle_docx.py`.\n\n')
    for i, (lab, b4, af) in enumerate(changes, 1):
        f.write(f'## {i}. {lab}\n\n**Before**\n\n```\n{b4}\n```\n\n**After**\n\n```\n{af}\n```\n\n')
    f.write('## Formatting only (no wording change)\n\n- Box, shift-table, closing and copyright `<div>` wrappers unwrapped (the generator would otherwise drop their content); kramdown `{: ...}` attribute lines removed.\n'
            '- Domain links such as [my4mlife.com/work](https://my4mlife.com/work) become plain text.\n- Sources list converted from HTML `<ol>` to a numbered list.\n'
            '- Contents entries are internal links to chapter headings (bookmarks).\n')
print('Wrote', args.out)
