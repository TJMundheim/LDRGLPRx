"""Render the At Work competitive analysis Markdown into one styled HTML page.
Usage: python3 build_outline_page.py <in.md> <out.html>"""
import re, sys, html, markdown

src, out = sys.argv[1], sys.argv[2]
md = open(src, encoding='utf-8').read()
# Drop the H1 (the page header carries it).
md = re.sub(r'^# .*\n', '', md, count=1)
# Python-Markdown needs a blank line before a list that follows a paragraph line.
md = re.sub(r'(?m)^(?![ \t]*(?:[-*] |\||\d+\. ))([^\n]*\S)\n(?=[ \t]*(?:- |\d+\. ))', r'\1\n\n', md)
body = markdown.markdown(md, extensions=['tables', 'fenced_code', 'toc', 'sane_lists'])
# Wide tables scroll on phones.
body = body.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')

# Section links from the H2s.
links = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)
def short(t):
    t = re.sub(r'<[^>]+>', '', html.unescape(t))
    t = re.sub(r'^Part \d+\.\s*', '', t)
    return t.split(':')[0].split('(')[0].strip()
nav = ''.join(f'<a href="#{i}">{html.escape(short(t))}</a>' for i, t in links)

Y, P, N = 'y', 'p', 'n'
cols = ['Platforms', 'Brain specialists', 'Mental-health apps', 'Enterprise benefits', 'My4MLife at Work']
rows = [
    ('Measures brain health, then measures it again', [N, P, P, N, Y]),
    ('Small daily habit loop, every day', [P, N, P, P, Y]),
    ('Keeps going after the first program', [P, N, P, P, Y]),
    ('Physician-led path behind the number', [N, N, P, P, Y]),
    ('Caregiver path built in', [N, P, N, N, Y]),
    ('Publishes its privacy number', [N, P, P, N, Y]),
    ('Team and company challenges', [Y, N, N, Y, Y]),
    ('Launch kit and "we run it for you"', [Y, P, Y, Y, P]),
    ('Published price', [P, P, N, N, P]),
    ('A book in every employee\'s hand', [N, N, N, N, Y]),
]
label = {Y: 'Yes', P: 'Partly', N: 'No'}
head = ''.join(f'<th>{c}</th>' for c in cols)
trs = ''.join(
    '<tr><th scope="row">' + html.escape(r) + '</th>' +
    ''.join(f'<td class="{"us " if i == 4 else ""}"><span class="dot {v}" aria-hidden="true"></span><span class="sr">{label[v]}</span></td>' for i, v in enumerate(vals)) +
    '</tr>' for r, vals in rows)

page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>At Work: Competitors and Site Outline</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>
/* VOICE: a strategy memo from a careful studio: calm, exact, conclusion first.
   IDEA: a captain's chart of the market, one matrix that shows the open water.
   PICTURE: the capability matrix, camps against us, filled and half-filled marks.
   COLOUR and TYPE: My4MLife navy and gold on white; Source Serif headings, Inter text.
   LAYOUT: header band with the finding and the matrix, sticky section links, long-form memo below. */
:root{{color-scheme:light dark;--bg:light-dark(#ffffff,#0c1422);--ink:light-dark(#18202c,#e7ebf2);--mute:light-dark(#5a6577,#9aa6b8);--navy:#13284a;--gold:#c9a24a;--line:light-dark(#e3e7ee,#243248);--zone:light-dark(#f4f6fa,#121d30);--us:light-dark(#fbf6e8,#1f2a20)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,sans-serif;overflow-x:clip}}
.band{{padding:clamp(28px,4vw,56px) max(5vw,16px)}}
.hero{{background:var(--navy);color:#f3f5f9}}
.wrap{{max-width:1040px;margin:0 auto}}
.kick{{color:var(--gold);font-weight:600;font-size:14px;margin:0 0 10px}}
h1{{font:700 clamp(30px,4.6vw,46px)/1.08 "Source Serif 4",Georgia,serif;margin:0 0 14px;text-wrap:balance}}
.lede{{font-size:17px;max-width:66ch;color:#d6dce8;margin:0 0 28px}}
.matrix{{background:#fff;color:#18202c;border-radius:10px;padding:18px 18px 8px;box-shadow:0 10px 30px rgba(0,0,0,.25)}}
.matrix table{{border-collapse:collapse;width:100%;font-size:14px}}
.matrix th,.matrix td{{padding:9px 8px;border-bottom:1px solid #e3e7ee;text-align:center;vertical-align:middle}}
.matrix thead th{{font-weight:600;font-size:13px;color:#5a6577;vertical-align:bottom}}
.matrix thead th:last-child{{color:#13284a}}
.matrix tbody th{{text-align:left;font-weight:600;width:34%}}
.matrix td.us{{background:#fbf6e8}}
.dot{{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid #13284a}}
.dot.y{{background:#13284a}}.dot.p{{background:linear-gradient(90deg,#13284a 50%,transparent 50%)}}.dot.n{{border-color:#c3cad6}}
.us .dot.y{{background:#c9a24a;border-color:#a98429}}.us .dot.p{{background:linear-gradient(90deg,#c9a24a 50%,transparent 50%);border-color:#a98429}}
.key{{display:flex;flex-wrap:wrap;gap:16px;font-size:13px;color:#5a6577;padding:10px 0 6px}}
.key span{{display:inline-flex;align-items:center;gap:6px}}
.sr{{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}
.note{{font-size:13px;color:#b9c2d3;margin:12px 0 0}}
nav.scroll{{display:flex;gap:6px;overflow-x:auto;padding:10px max(5vw,16px);background:var(--zone);border-bottom:1px solid var(--line)}}
nav.scroll a{{flex:none;color:var(--ink);text-decoration:none;font-size:14px;padding:8px 12px;border-radius:999px;border:1px solid var(--line);background:var(--bg)}}
nav.scroll a:focus-visible,nav.scroll a:hover{{border-color:var(--gold);outline:none}}
@media(min-width:900px){{nav.scroll{{position:sticky;top:0;z-index:2}}}}
main{{max-width:760px;margin:0 auto}}
main h2{{font:700 clamp(24px,3vw,32px)/1.15 "Source Serif 4",Georgia,serif;margin:56px 0 14px;padding-top:18px;border-top:1px solid var(--line);text-wrap:balance}}
main h3{{font:700 21px/1.25 "Source Serif 4",Georgia,serif;margin:36px 0 8px;color:var(--ink)}}
main h4{{font:600 17px/1.35 Inter,sans-serif;margin:30px 0 6px}}
main p,main li{{max-width:70ch}}
main ul,main ol{{padding-left:1.3em}}main li{{margin:5px 0}}
main strong{{font-weight:600}}
main a{{color:inherit;text-decoration-color:var(--gold)}}
main table{{border-collapse:collapse;width:100%;font-size:14.5px;margin:12px 0}}
main th,main td{{border-bottom:1px solid var(--line);padding:9px 8px;text-align:left;vertical-align:top}}
main thead th{{font-weight:600;background:var(--zone)}}
pre{{background:var(--zone);border:1px solid var(--line);border-radius:8px;padding:14px 16px;font-size:13px;line-height:1.5}}
pre,.scroll{{overflow-x:auto}}code{{overflow-wrap:anywhere}}
hr{{border:0;border-top:1px solid var(--line);margin:32px 0}}
html{{scroll-padding-top:72px;scroll-behavior:smooth}}
@media(prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
footer{{color:var(--mute);font-size:14px;text-align:center}}
@media(max-width:600px){{.matrix{{padding:10px}}.matrix table{{font-size:12.5px}}.matrix tbody th{{width:auto}}main table{{font-size:13px}}}}
</style></head><body>
<header class="band hero"><div class="wrap">
<p class="kick">My4MLife at Work · Strategy memo · December 5, 2026</p>
<h1>Nobody else measures the mind, builds a daily habit and keeps going all year. That is our open water.</h1>
<p class="lede">An analysis of 15 corporate wellness vendors from Dr. TJ&rsquo;s side-by-side, what to borrow from each (structure, never content), and the full outline for a superior My4MLife at Work site. Everything already built stays and becomes the foundation.</p>
<div class="matrix"><div class="scroll"><table><thead><tr><th></th>{head}</tr></thead><tbody>{trs}</tbody></table></div>
<div class="key"><span><span class="dot y"></span>Yes</span><span><span class="dot p"></span>Partly</span><span><span class="dot n"></span>No</span><span>Gold column: us today, or with the Phase 1 build</span></div></div>
<p class="note">Competitor marks summarize each camp from their own websites; their claims are not independently checked. Our &ldquo;partly&rdquo; marks are honest: the launch kit is Phase 1, and price is your decision.</p>
</div></header>
<nav class="scroll" aria-label="Sections">{nav}</nav>
<main class="band">{body}</main>
<footer class="band">Don&rsquo;t lose your identity and your dignity while you still have a choice.<br>Source: docs/plan/at-work-competitive-analysis-and-site-outline-2026-12-05.md</footer>
</body></html>'''
open(out, 'w', encoding='utf-8').write(page)
print('wrote', out, len(page), 'bytes;', len(links), 'sections')
