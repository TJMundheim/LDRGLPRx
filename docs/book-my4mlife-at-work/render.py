#!/usr/bin/env python3
"""Render docs/book-my4mlife-at-work/draft/_MASTER.md to a print-ready 6x9 PDF.

Adapted from docs/book-cys/render.py.

  python3 render.py                     # HTML only  -> draft/_MASTER.html
  python3 render.py --pdf               # HTML + PDF named after the title, e.g. My4MLife-Wellness-at-Work-v1.pdf
  python3 render.py --pdf OUT.pdf       # HTML + PDF at a path you choose
  python3 render.py --pdf --bw          # grayscale palette for a black-and-white interior

THE TITLE lives in ONE place: the first line of draft/_MASTER.md,
    <!-- BOOK_TITLE: My4MLife Wellness at Work -->
Every {{TITLE}} in the manuscript is filled in from it. Change that line to rename the book.

Part-opener art: a line that is exactly  [ART: name]  injects a hand-written inline SVG
illustration (names: walk-coffee, lunch-table, walk-meeting). No photos, no external images.
(Legacy: [PHOTO: ...] still becomes an empty spacer, but the book no longer uses it.)

With --pdf, if PyMuPDF (`fitz`) is importable, a second pass reads the PDF outline
and writes real page numbers into the table of contents. Needs: `markdown`; Chrome.
"""
import argparse
import html
import markdown
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
md_path = ROOT / 'draft' / '_MASTER.md'
html_path = ROOT / 'draft' / '_MASTER.html'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
VERSION = 'v1'

ap = argparse.ArgumentParser()
ap.add_argument('--pdf', nargs='?', const='', help='write a PDF (default name from the title) via headless Chrome')
ap.add_argument('--master', default=None, help='alternate master markdown (path relative to this folder), e.g. draft/_MASTER-research-voice.md')
ap.add_argument('--suffix', default='', help='extra suffix for the default PDF name, e.g. research-voice')
ap.add_argument('--bw', action='store_true', help='grayscale palette (B&W interior)')
ap.add_argument('--generic', action='store_true', help='welcome-email edition: no per-company box; keeps <!-- GENERIC: ... --> text, drops <!-- COMPANY --> ... <!-- /COMPANY --> blocks')
args = ap.parse_args()

if args.master:
    md_path = ROOT / args.master
    html_path = md_path.with_suffix('.html')
md_text = md_path.read_text(encoding='utf-8')
m = re.match(r'\s*<!--\s*BOOK_TITLE:\s*(.+?)\s*-->', md_text)
if not m:
    raise SystemExit('First line of _MASTER.md must be <!-- BOOK_TITLE: ... -->')
TITLE = m.group(1)
md_text = md_text.replace('{{TITLE}}', TITLE)
if args.generic:
    md_text = re.sub(r'<!-- COMPANY -->.*?<!-- /COMPANY -->\n?', '', md_text, flags=re.S)
    md_text = re.sub(r'<!-- GENERIC:\s*(.*?)\s*-->', r'\1', md_text, flags=re.S)
else:
    md_text = re.sub(r'<!-- GENERIC:.*?-->\n?', '', md_text, flags=re.S)


# ---- Part-opener illustrations: hand-written inline SVG, flat shapes, B&W-safe ----
if args.bw:
    NAVY, GRAY, LIGHT, ACC, SKIN, WHITE = '#111111', '#777777', '#dddddd', '#999999', '#eeeeee', '#ffffff'
else:
    NAVY, GRAY, LIGHT, ACC, SKIN, WHITE = '#1a3656', '#8c97a6', '#dfe5ec', '#D9822B', '#f1d9c3', '#ffffff'


def person(x, y, body, hair, long_hair=False, walk=0, arm_cup=None, sit=False):
    """Simple flat figure. (x, y) = feet centre (standing) or seat-hip centre (sit). Height ~170."""
    g = []
    if sit:
        # torso rises from seat; legs hidden by table
        g.append(f'<rect x="{x-24}" y="{y-88}" width="48" height="90" rx="22" fill="{body}"/>')
        hy = y - 112
    else:
        sw = 18 * walk
        g.append(f'<line x1="{x-8}" y1="{y-70}" x2="{x-8-sw}" y2="{y}" stroke="{NAVY}" stroke-width="15" stroke-linecap="round"/>')
        g.append(f'<line x1="{x+8}" y1="{y-70}" x2="{x+8+sw}" y2="{y}" stroke="{GRAY}" stroke-width="15" stroke-linecap="round"/>')
        g.append(f'<rect x="{x-24}" y="{y-150}" width="48" height="94" rx="22" fill="{body}"/>')
        hy = y - 174
    if long_hair:
        g.append(f'<rect x="{x-23}" y="{hy-21}" width="46" height="42" rx="20" fill="{hair}"/>')
    g.append(f'<circle cx="{x}" cy="{hy}" r="19" fill="{SKIN}" stroke="{NAVY}" stroke-width="2"/>')
    g.append(f'<path d="M{x-19} {hy-6} A19 19 0 0 1 {x+19} {hy-6} Q{x} {hy-16} {x-19} {hy-6}Z" fill="{hair}"/>')
    g.append(f'<circle cx="{x-7}" cy="{hy+2}" r="2" fill="{NAVY}"/><circle cx="{x+7}" cy="{hy+2}" r="2" fill="{NAVY}"/>')
    g.append(f'<path d="M{x-6} {hy+10} Q{x} {hy+15} {x+6} {hy+10}" fill="none" stroke="{NAVY}" stroke-width="2" stroke-linecap="round"/>')
    return ''.join(g)


def cup(x, y):
    return (f'<rect x="{x}" y="{y}" width="16" height="19" rx="3" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<path d="M{x+16} {y+5} h5 a4 4 0 0 1 0 9 h-5" fill="none" stroke="{NAVY}" stroke-width="2.5"/>'
            f'<path d="M{x+5} {y-4} q-3 -5 0 -9 M{x+11} {y-4} q-3 -5 0 -9" fill="none" stroke="{GRAY}" stroke-width="2" stroke-linecap="round"/>')


def arm(x1, y1, x2, y2, color):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="13" stroke-linecap="round"/>'


def svg_wrap(inner, label):
    return (f'<div class="art"><svg viewBox="0 0 600 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{label}">'
            f'<rect x="0" y="0" width="600" height="340" rx="18" fill="{LIGHT}"/>{inner}</svg></div>')


def art_walk_coffee():
    i = f'<circle cx="480" cy="70" r="30" fill="{ACC}"/>'
    i += f'<path d="M0 250 Q150 190 300 235 T600 220 V340 H0Z" fill="{GRAY}" opacity=".35"/>'
    i += f'<rect x="0" y="270" width="600" height="70" fill="{GRAY}" opacity=".5"/>'
    i += f'<rect x="60" y="150" width="14" height="120" fill="{GRAY}"/><circle cx="67" cy="125" r="46" fill="{GRAY}"/><circle cx="40" cy="150" r="30" fill="{GRAY}"/><circle cx="96" cy="150" r="30" fill="{GRAY}"/>'
    i += person(240, 300, NAVY, NAVY, walk=1)
    i += arm(252, 190, 278, 214, NAVY) + cup(272, 196)
    i += person(360, 300, ACC, NAVY, long_hair=True, walk=-1)
    i += arm(348, 190, 322, 214, ACC) + cup(298, 196)
    return svg_wrap(i, 'A man and a woman walking outside with coffee cups')


def art_lunch_table():
    i = f'<rect x="0" y="250" width="600" height="90" fill="{GRAY}" opacity=".5"/>'
    i += f'<rect x="440" y="40" width="110" height="90" rx="8" fill="{WHITE}" stroke="{GRAY}" stroke-width="4"/><line x1="495" y1="40" x2="495" y2="130" stroke="{GRAY}" stroke-width="4"/>'
    i += person(170, 262, ACC, NAVY, long_hair=True, sit=True)
    i += person(430, 262, NAVY, NAVY, sit=True)
    # table
    i += f'<rect x="90" y="236" width="420" height="16" rx="8" fill="{NAVY}"/><rect x="290" y="252" width="20" height="78" fill="{NAVY}"/><rect x="250" y="326" width="100" height="10" rx="5" fill="{NAVY}"/>'
    for cx in (200, 400):
        i += f'<ellipse cx="{cx}" cy="232" rx="42" ry="9" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5"/>'
        i += f'<ellipse cx="{cx-14}" cy="229" rx="12" ry="4" fill="{ACC}"/><ellipse cx="{cx+10}" cy="229" rx="10" ry="4" fill="{GRAY}"/><ellipse cx="{cx+2}" cy="233" rx="8" ry="3" fill="{NAVY}"/>'
        # fork resting on plate edge, tines down
    for fx in (252, 348):
        i += f'<line x1="{fx}" y1="226" x2="{fx+18}" y2="236" stroke="{NAVY}" stroke-width="3" stroke-linecap="round"/>'
    i += arm(190, 190, 208, 226, ACC) + arm(410, 190, 392, 226, NAVY)
    # speech bubbles with dots only (no text)
    i += f'<rect x="215" y="82" width="62" height="36" rx="16" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5"/><circle cx="234" cy="100" r="4" fill="{NAVY}"/><circle cx="246" cy="100" r="4" fill="{NAVY}"/><circle cx="258" cy="100" r="4" fill="{NAVY}"/>'
    i += f'<rect x="325" y="82" width="62" height="36" rx="16" fill="{WHITE}" stroke="{NAVY}" stroke-width="2.5"/><circle cx="344" cy="100" r="4" fill="{ACC}"/><circle cx="356" cy="100" r="4" fill="{ACC}"/><circle cx="368" cy="100" r="4" fill="{ACC}"/>'
    return svg_wrap(i, 'Two people at a table, each with a lunch plate, forks down, talking')


def art_walk_meeting():
    i = f'<circle cx="90" cy="64" r="28" fill="{ACC}"/>'
    i += f'<rect x="330" y="50" width="220" height="220" fill="{GRAY}" opacity=".55"/>'
    for r in range(4):
        for c in range(3):
            i += f'<rect x="{352+c*66}" y="{70+r*48}" width="40" height="30" rx="4" fill="{WHITE}"/>'
    i += f'<rect x="0" y="270" width="600" height="70" fill="{GRAY}" opacity=".5"/>'
    i += person(120, 305, NAVY, NAVY, walk=1)
    i += person(200, 305, ACC, NAVY, long_hair=True, walk=-1)
    i += person(280, 305, GRAY, NAVY, walk=1)
    i += person(360, 305, NAVY, NAVY, long_hair=True, walk=-1)
    return svg_wrap(i, 'A small group on a walking meeting outside an office building')


ART = {'walk-coffee': art_walk_coffee, 'lunch-table': art_lunch_table, 'walk-meeting': art_walk_meeting}


def preprocess(text):
    """Turn typed underscore blanks into write-in rules, and [PHOTO: ...] lines into spacers."""
    out = []
    for line in text.split('\n'):
        stripped = line.strip()
        if stripped == '&nbsp;':
            continue
        am = re.fullmatch(r'\[ART:\s*([a-z-]+)\]', stripped)
        if am:
            out.append('<div class="art-slot">' + ART[am.group(1)]().replace('\n', ' ') + '</div>')
            continue
        ph = re.fullmatch(r'\[PHOTO:\s*(.+)\]', stripped)
        if ph:
            out.append(f'<div class="photo-slot" data-photo="{html.escape(ph.group(1))}"></div>')
            continue
        if re.fullmatch(r'_{10,}', stripped):
            out.append('<div class="writeline"></div>')
            continue
        runs = re.findall(r'_{4,}', line)
        pairs = re.findall(r'(\*\*[^*]+\*\*)\s*_{4,}', line)
        if len(pairs) >= 2 and re.fullmatch(r'(\s*\*\*[^*]+\*\*\s*_{4,}\s*)+', line):
            for label in pairs:
                out += [label + ' <span class="fill grow"></span>', '{: .writein .row }', '']
            continue
        if stripped.startswith('**') and len(runs) == 1 and re.search(r'_{4,}\s*$', line):
            cls = '.writein'
            if re.match(r'\*\*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\*\*', stripped):
                cls += ' .daily'
            out.append(re.sub(r'\s*_{4,}\s*$', ' <span class="fill grow"></span>', line))
            out.append('{: ' + cls + ' }')
            continue
        out.append(re.sub(r'_{4,}', '<span class="fill"></span>', line))
    return '\n'.join(out)


FRONT_IDS = {'title-page', 'contents'}


def build_body(toc_pages=None):
    body = markdown.markdown(
        preprocess(md_text),
        extensions=['extra', 'sane_lists', 'smarty', 'toc'],
        output_format='html5',
    )
    # Wrap each h1 and what follows in <section class="sec-ID"> so CSS can be scoped per chapter.
    parts = re.split(r'(?=<h1[^>]* id=")', body)
    wrapped = ['<section class="sec-prelude front">' + parts[0] + '</section>']
    for part in parts[1:]:
        sid = re.match(r'<h1[^>]* id="([^"]+)"', part).group(1)
        extra = ' front' if sid in FRONT_IDS else ''
        if sid.startswith('part-'):
            extra += ' part-opener'
        wrapped.append(f'<section class="sec-{sid}{extra}">' + part + '</section>')
    body = '\n'.join(wrapped)
    if toc_pages:
        body = add_toc_numbers(body, toc_pages)
    return body


def norm(s):
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s)
    return re.sub(r'\s+', '', s)


def add_toc_numbers(body, pages):
    start = body.index('<section class="sec-contents front">')
    end = body.index('</section>', start)
    toc = body[start:end]

    def li(m):
        inner = m.group(1)
        pg = pages.get(norm(inner))
        if pg is None:
            return m.group(0)
        return f'<li><span class="toc-t">{inner}</span><span class="toc-p">{pg}</span></li>'

    toc = re.sub(r'<li>(.*?)</li>', li, toc, flags=re.S)
    return body[:start] + toc + body[end:]


CSS = """
@page {
  size: 6in 9in;
  margin: 0.75in 0.7in 0.85in 0.7in;
  @bottom-center {
    content: counter(page);
    font-family: 'Inter', sans-serif;
    font-size: 9pt;
    color: #888;
  }
}

body {
  font-family: 'Georgia', 'Source Serif Pro', 'Times New Roman', serif;
  font-size: 11.5pt;
  line-height: 1.58;
  color: #1a1a1a;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  hyphens: auto;
}

h1, h2, h3, h4 {
  font-family: 'Georgia', 'Playfair Display', serif;
  color: #2B50C8;
  line-height: 1.15;
  page-break-after: avoid;
}

h1 {
  font-size: 26pt;
  font-weight: 700;
  margin: 1.6em 0 0.5em;
  text-align: center;
  page-break-before: always;
  color: #A6841C;
  letter-spacing: 0.01em;
}
h1::after {
  content: "";
  display: block;
  width: 64px;
  height: 3px;
  background: #d4af5a;
  margin: 0.5em auto 0;
  border-radius: 2px;
}

h1 + p { display: flow-root; }
h1 + p::first-letter {
  float: left;
  font-family: 'Georgia', 'Playfair Display', serif;
  font-size: 3.4em;
  line-height: 0.78;
  font-weight: 700;
  color: #A6841C;
  padding: 0.02em 0.1em 0 0;
}
/* No drop cap on an all-italic intro line */
h1 + p:has(> em:only-child)::first-letter {
  float: none; font-size: inherit; line-height: inherit; font-weight: inherit; color: inherit; padding: 0;
}

/* Title page */
.sec-title-page > h1 { font-size: 30pt; margin-top: 0.9in; line-height: 1.12; }
.sec-title-page > h1 + h2 { border-bottom: none; text-align: center; font-size: 14pt; font-style: italic; font-weight: 400; margin-top: 0.8em; }
.sec-title-page > p { text-align: center; }
.sec-title-page > p::first-letter { float: none !important; font-size: inherit !important; color: inherit !important; padding: 0 !important; }

/* Company welcome page (prelude) */
.company-page { padding-top: 0.1in; }
.company-box {
  border: 2px dashed #A6841C;
  border-radius: 6px;
  height: 2.9in;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  margin: 0 0 0.35in;
  font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
  color: #A6841C;
  text-align: center;
}
.company-box p { margin: 0.15em 0; text-align: center; letter-spacing: 0.06em; }
.company-box .cb-label { font-size: 13pt; font-weight: 700; }
.company-box .cb-qr { font-size: 11pt; border: 1px dashed #A6841C; width: 1.2in; height: 1.2in; display: flex; align-items: center; justify-content: center; margin: 0.25em 0; }
.company-box .cb-link { font-size: 10pt; }
.company-box .cb-note { font-size: 7.5pt; color: #999; max-width: 3.6in; letter-spacing: 0; margin-top: 0.5em; }
.company-page h3 { text-align: center; font-size: 16pt; color: #A6841C; margin-top: 0; }
.company-page p { text-align: left; }

/* Part openers: a quiet page with room for a photo */
section.part-opener > h1 { font-size: 30pt; margin-top: 0.4in; }
.photo-slot { height: 3.1in; margin: 0.25in 0; }
.art-slot { margin: 0.25in 0; text-align: center; }
.art-slot svg { width: 4.6in; height: 2.6in; }
section.part-opener > p { text-align: center; font-size: 12.5pt; }

h2 {
  font-size: 16pt;
  font-weight: 700;
  margin: 1.5em 0 0.45em;
  border-bottom: 1px solid #d4af5a;
  padding-bottom: 0.2em;
}
h2 + h3, h1 + h2 { page-break-before: avoid; }
h3 { font-size: 13.5pt; font-weight: 600; margin: 1.3em 0 0.4em; color: #2B50C8; }
h4 { font-size: 12pt; font-weight: 700; margin: 1em 0 0.3em; color: #2B50C8; }

p { margin: 0 0 0.8em; text-align: justify; }

blockquote {
  margin: 1.2em 0.6em;
  padding: 0.5em 1em;
  border-left: 3px solid #d4af5a;
  color: #333;
  background: #fbf7ec;
  page-break-inside: avoid;
}
blockquote p { text-align: left; margin-bottom: 0.4em; }
blockquote p:last-child { margin-bottom: 0; }

ul, ol { margin: 0.5em 0 0.9em 1.3em; padding: 0; }
li { margin: 0.25em 0; }

hr { border: none; border-top: 2px solid #d4af5a; width: 38%; margin: 1.8em auto; }

/* "At work" and "Your schedule" boxes */
.box {
  border: 1.5px solid #d4af5a;
  border-radius: 6px;
  background: #fdfaf2;
  padding: 0.55em 0.9em 0.3em;
  margin: 1.1em 0;
  font-size: 10.3pt;
  line-height: 1.45;
  break-inside: avoid;
  page-break-inside: avoid;
}
.box.sched { background: #f3f6fd; border-color: #2B50C8; }
.box > p:first-child { font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.08em; font-size: 9pt; margin-bottom: 0.35em; }
.box > p:first-child strong { color: #A6841C; }
.box.sched > p:first-child strong { color: #2B50C8; }
.box p, .box li { text-align: left; }
.box ul { margin: 0.2em 0 0.5em 1.1em; }
.box li { margin: 0.3em 0; }

table {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
  page-break-inside: avoid;
  font-size: 9.5pt;
}
th, td { border: 1px solid #ccc; padding: 5px 7px; text-align: center; }
th { background: #f3e8c8; font-family: 'Georgia', serif; font-weight: 700; color: #0a1628; }
td:first-child, th:first-child { text-align: left; }

/* Your Day, Your Shift: one dense page */
.shift-table table { font-size: 8pt; line-height: 1.28; margin-top: 0.4em; }
.shift-table th, .shift-table td { padding: 3px 3.5px; text-align: left; vertical-align: top; }
.sec-your-day-your-shift p { font-size: 10pt; text-align: left; margin-bottom: 0.4em; }
.sec-your-day-your-shift > h1 { margin-top: 0.4em; }

/* The Counts on One Page: must stay on one page */
.sec-the-counts-on-one-page > h1 { margin-top: 0.2em; font-size: 22pt; }
.sec-the-counts-on-one-page p { font-size: 9.6pt; line-height: 1.4; text-align: left; margin-bottom: 0.45em; }
.sec-the-counts-on-one-page table { font-size: 9.6pt; margin: 0.6em 0; }
.sec-the-counts-on-one-page th, .sec-the-counts-on-one-page td { padding: 5px 6px; text-align: left; }
.sec-the-counts-on-one-page > h1 + p::first-letter,
.sec-your-day-your-shift > h1 + p::first-letter { float: none; font-size: inherit; line-height: inherit; font-weight: inherit; color: inherit; padding: 0; }

strong { color: #2B50C8; }
em { color: inherit; }
a { color: #1a3656; text-decoration: none; hyphens: none; white-space: nowrap; }

/* ── The Logbook ───────────────────────────────────────────────────────── */
.sec-the-18-week-logbook h2[id^="week-"],
.sec-the-18-week-logbook h2[id^="before-week"],
.sec-the-18-week-logbook h2[id^="after-week"] {
  page-break-before: always;
  border-bottom: none;
  text-align: center;
  font-size: 20pt;
  margin-top: 0;
  margin-bottom: 0.2em;
}
.sec-the-18-week-logbook h2[id^="week-"] + p {
  text-align: center;
  font-size: 10.5pt;
  margin: 0.1em auto 0.35em;
}
.sec-the-18-week-logbook p.move {
  text-align: left;
  font-size: 9.2pt;
  line-height: 1.38;
  background: #fbf7ec;
  border-left: 3px solid #d4af5a;
  padding: 0.35em 0.6em;
  margin: 0 0 0.4em;
}
.sec-the-18-week-logbook h2[id^="week-"] ~ table { font-size: 9.2pt; margin: 0.4em 0 0.6em; }
.sec-the-18-week-logbook h2[id^="week-"] ~ table td,
.sec-the-18-week-logbook h2[id^="week-"] ~ table th { padding: 4px 5px; }
.sec-the-18-week-logbook h2[id^="week-"] ~ table td:not(:first-child) { font-size: 12pt; line-height: 1; padding: 3px 4px; }
.sec-the-18-week-logbook h2[id^="week-"] ~ table td:first-child { white-space: nowrap; }
.sec-the-18-week-logbook h2[id^="before-week"] + p,
.sec-the-18-week-logbook h2[id^="after-week"] + p { text-align: center; font-style: italic; }
.sec-the-18-week-logbook > p { text-align: left; }

h3[id^="this-weeks-daily-notes"] {
  page-break-before: always;
  text-align: center;
  font-size: 16pt;
  margin-top: 0.4em;
}
h3[id^="this-weeks-daily-notes"] + p { text-align: center; font-size: 10pt; }

/* Write-in blanks (made from typed underscores by preprocess()) */
.fill {
  display: inline-block;
  width: 1.15in;
  border-bottom: 1px solid #777;
  height: 1.1em;
  vertical-align: baseline;
  margin-left: 0.2em;
}
p .fill { width: 0.7in; }
td .fill { width: 1.1in; }
td:not(:first-child) .fill { width: 0.75in; }
p.writein { text-align: left; margin: 0.45em 0 0.3em; font-size: 10pt; }
p.writein .fill.grow { display: block; width: 100%; height: 1.35em; margin: 0; }
p.writein.daily, p.writein.row { display: flex; align-items: baseline; gap: 0.4em; }
p.writein.daily { margin: 0 0 0.6in; font-size: 11pt; }
p.writein.row { margin: 0.3em 0; }
p.writein.daily strong { flex: 0 0 0.5in; }
p.writein.daily .fill.grow, p.writein.row .fill.grow { flex: 1; width: auto; height: 1.1em; }
.writeline { border-bottom: 1px solid #777; height: 0.34in; }
.writeline + p { margin-top: 1em; }

/* FAQ: each question on its own line */
.sec-questions-people-ask-at-work p > strong:first-child { display: block; margin-top: 0.7em; }
.sec-questions-people-ask-at-work p { text-align: left; }

/* Front matter: no folios */
@page front { @bottom-center { content: none; } }
section.front { page: front; }

.copyright p { font-size: 8.4pt; line-height: 1.42; margin-bottom: 0.65em; text-align: left; }

/* Table of contents with page numbers */
.sec-contents > h1 { margin-top: 0.2em; }
.sec-contents ul { list-style: none; margin-left: 0; }
.sec-contents li { display: flex; align-items: baseline; gap: 0.5em; font-size: 10.2pt; line-height: 1.3; margin: 0.16em 0; }
.sec-contents li:has(strong) { margin-top: 0.6em; }
.sec-contents .toc-t { flex: 1; }
.sec-contents .toc-p { min-width: 1.6em; text-align: right; font-variant-numeric: tabular-nums; }

/* Sources */
ol.sources { font-size: 8.8pt; line-height: 1.42; margin-left: 1.2em; }
ol.sources li { margin: 0 0 0.45em; text-align: left; }

/* Closing page */
.disclaimer { font-size: 8.5pt; color: #555; text-align: left; margin-top: 1.4em; }
.closing { page-break-before: always; text-align: center; padding-top: 2.4in; }
.closing p { text-align: center; font-size: 13pt; margin-bottom: 1.1em; }
"""

if args.bw:
    for a, b in [('#2B50C8', '#111111'), ('#A6841C', '#111111'), ('#d4af5a', '#8a8a8a'),
                 ('#f3e8c8', '#e4e4e4'), ('#fbf7ec', '#f1f1f1'), ('#fdfaf2', '#f4f4f4'),
                 ('#f3f6fd', '#f1f1f1'), ('#1a3656', '#111111'),
                 ('#0a1628', '#111111'), ('#1a1a1a', '#000000'), ('#888', '#555')]:
        CSS = CSS.replace(a, b)


def write_html(body):
    html_doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>{html.escape(TITLE)}</title>
<style>{CSS}</style>
</head>
<body>
{body}
</body>
</html>
"""
    html_path.write_text(html_doc, encoding='utf-8')
    print(f"Wrote {html_path}")


def chrome_pdf(out):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                    '--generate-pdf-document-outline', f'--print-to-pdf={out}',
                    html_path.as_uri()], check=True, capture_output=True)
    print(f"Wrote {out}")


write_html(build_body())
if args.pdf is not None:
    out = args.pdf or str(ROOT / (re.sub(r'[^A-Za-z0-9]+', '-', TITLE).strip('-') + f'-{VERSION}' + ('-bw' if args.bw else '') + ('-welcome' if args.generic else '') + (f'-{args.suffix}' if args.suffix else '') + '.pdf'))
    chrome_pdf(out)
    try:
        import fitz  # PyMuPDF
    except ImportError:
        fitz = None
        print('PyMuPDF not available: table of contents left without page numbers')
    if fitz:
        doc = fitz.open(out)
        pages = {}
        best = {}
        for lvl, title, pg in doc.get_toc():  # a chapter (lowest level) beats a same-named subsection
            k = norm(title)
            if k not in best or lvl < best[k][0]:
                best[k] = (lvl, pg)
        pages = {k: pg for k, (_l, pg) in best.items()}
        print(f'{doc.page_count} pages')
        doc.close()
        write_html(build_body(pages))
        chrome_pdf(out)
