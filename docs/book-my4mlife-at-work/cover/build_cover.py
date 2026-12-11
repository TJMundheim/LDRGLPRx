#!/usr/bin/env python3
"""Build the My4MLife Wellness at Work paperback full wrap (HTML, PDF, previews, Kindle JPEG).
Usage: python3 build_cover.py --pages 119
Fonts: Anton (SIL OFL, docs/design/cys/fonts) + Arial (macOS). Needs Chrome, PyMuPDF, Pillow.
Same method as docs/book-cys/cover/build_cover.py."""
import argparse, pathlib, subprocess, fitz
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('--pages', type=int, default=119, help='billed interior page count')
PAGES_BILLED = ap.parse_args().pages
D = pathlib.Path(__file__).resolve().parent
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
FONT = '/Users/thomasmundheim/Development/LDRGLPRx/docs/design/cys/fonts/Anton-Regular.ttf'
TEAL, NAVY, YEL, WHITE = '#00A383', '#0A1628', '#FFD400', '#FFFFFF'
SPINE = round(PAGES_BILLED * 0.002252, 3)   # B&W on white paper, KDP formula (same as CYS)
BLEED, TRIM_W, TRIM_H = 0.125, 6.0, 9.0
W = round(BLEED + TRIM_W + SPINE + TRIM_W + BLEED, 3)
H = TRIM_H + 2 * BLEED
SX = BLEED + TRIM_W                    # spine left edge
FX = SX + SPINE                        # front trim-left edge
IX = FX + 0.4                          # live text left (0.4in inside trim)
TW = 5.2
imp = fitz.Font(fontfile=FONT)
def size_for(txt, width): return width / imp.text_length(txt, fontsize=1)
CAP = 0.86
def line(txt, base, height, fill, width=TW, x=None):
    s = size_for(txt, width); sy = height / (s * CAP)
    return f'<text transform="translate({(IX if x is None else x):.3f},{base:.3f}) scale(1,{sy:.4f})" font-size="{s:.4f}" fill="{fill}">{txt}</text>'
P = []
# navy band behind title (front only, bleeds off right edge)
BAND_T, BAND_B = 2.95, 6.4
P.append(f'<rect x="{FX:.3f}" y="{BAND_T}" width="{W-FX:.3f}" height="{BAND_B-BAND_T:.2f}" fill="{NAVY}"/>')
# hook: giant 18 + stack
P.append(f'<text x="{IX-0.04:.3f}" y="2.38" font-size="2.35" fill="{NAVY}">18</text>')
SX2 = IX + 2.55
FS = size_for('A HEALTHIER BODY.', 2.65)
stack = [('WEEKS.', WHITE), ('MORE ENERGY.', WHITE), ('A HEALTHIER BODY.', WHITE), ('A SHARPER MIND.', WHITE)]
for i, (tx, c) in enumerate(stack):
    P.append(f'<text x="{SX2:.3f}" y="{0.95+i*0.5:.3f}" font-size="{FS:.4f}" fill="{c}">{tx}</text>')
# WEEKS. is the first line: make it navy-outlined emphasis by size; thin yellow rule under stack
P.append(f'<rect x="{SX2:.3f}" y="2.68" width="2.65" height="0.06" fill="{NAVY}"/>')
# title inside band
P.append(f'<text x="{IX:.3f}" y="3.72" font-size="{size_for("My4MLife",2.4):.4f}" fill="{WHITE}">My4MLife</text>')
P.append(line('WELLNESS', 5.1, 1.2, YEL))
P.append(f'<rect x="{IX:.3f}" y="5.28" width="{TW}" height="0.05" fill="{YEL}"/>')
P.append(line('AT WORK', 6.1, 0.62, WHITE))
# subtitle (HTML below), pill, author
P.append(f'<rect x="{IX:.3f}" y="7.62" width="3.1" height="0.36" rx="0.18" fill="{NAVY}"/>')
P.append(f'<text x="{IX+0.18:.3f}" y="7.855" font-family="Arial" font-weight="700" font-size="0.15" fill="{YEL}">With the 18-week Logbook</text>')
by = size_for('DR. TJ MUNDHEIM', 3.4)
P.append(f'<text x="{IX:.3f}" y="8.6" font-size="{by:.4f}" fill="{NAVY}" letter-spacing="0.03">DR. TJ MUNDHEIM</text>')
# spine (KDP: no spine text under 79 pages)
P.append(f'<rect x="{SX:.3f}" y="0" width="{SPINE}" height="{H}" fill="{NAVY}"/>')
if PAGES_BILLED >= 79:
    cx = SX + SPINE / 2; sz = 0.20; cap = sz * CAP
    P.append(f'<g transform="translate({cx-cap/2:.3f},0.5) rotate(90)" font-size="{sz}">'
             f'<text x="0" y="0" fill="{WHITE}">My4MLife </text>'
             f'<text x="{imp.text_length("My4MLife ",sz):.3f}" y="0" fill="{YEL}">WELLNESS AT WORK</text>'
             f'<text x="{H-1.0:.3f}" y="0" fill="{WHITE}" text-anchor="end">DR. TJ MUNDHEIM</text></g>')
# back: barcode area (2 x 1.2in, 0.25in from trim bottom/right)
BCX = BLEED + TRIM_W - 0.25 - 2.0; BCY = BLEED + TRIM_H - 0.25 - 1.2
P.append(f'<rect x="{BCX:.3f}" y="{BCY:.3f}" width="2.0" height="1.2" fill="{WHITE}"/>')
svg = f'<svg class="art" viewBox="0 0 {W} {H}" width="{W}in" height="{H}in" xmlns="http://www.w3.org/2000/svg" font-family="Anton">{"".join(P)}</svg>'
BX = BLEED + 0.4
html = f'''<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>My4MLife Wellness at Work - Full Wrap Paperback 6x9</title>
<style>
/* GEOMETRY: 6x9 trim, {BLEED}in bleed, {PAGES_BILLED} pages, B&W white paper.
   Spine = {PAGES_BILLED} x 0.002252 = {SPINE}in. Wrap = {W}in x {H}in.
   Back trim {BLEED}-{BLEED+TRIM_W}; spine {SX}-{FX:.3f}; front {FX:.3f}-{FX+TRIM_W:.3f}. */
@page {{ size:{W}in {H}in; margin:0 }}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:{W}in;height:{H}in;background:{TEAL};overflow:hidden}}
.art{{position:absolute;left:0;top:0}}
@font-face{{font-family:Anton;src:url("file://{FONT}")}}
.sub{{position:absolute;left:{IX:.3f}in;top:6.68in;width:{TW}in;font-family:Arial,sans-serif;font-weight:700;font-size:13.5pt;line-height:1.28;color:{NAVY}}}
.back{{position:absolute;left:{BX}in;top:0.65in;width:5.0in;font-family:Arial,sans-serif;color:{NAVY}}}
.quote{{font-family:Anton;color:{NAVY};font-size:0.56in;line-height:1.05;text-transform:uppercase;white-space:nowrap}}
.rule{{width:1.2in;height:0.06in;background:{YEL};margin:0.2in 0 0.22in}}
.blurb{{font-size:13pt;line-height:1.38;margin-bottom:0.12in;width:4.9in;font-weight:500}}
.dig{{position:absolute;left:{BX}in;top:4.4in;width:3.0in;background:{NAVY};color:{YEL};font-family:Anton;font-size:0.27in;line-height:1.12;padding:0.16in 0.2in;text-transform:uppercase}}
.author{{position:absolute;left:{BX}in;top:5.95in;width:5.35in;display:flex;gap:0.22in;align-items:center;font-family:Arial,sans-serif;color:{NAVY}}}
.author img{{width:1.4in;height:1.4in;object-fit:cover;object-position:center 15%;border:0.05in solid {YEL};flex-shrink:0}}
.aname{{font-family:Anton;font-size:0.3in;line-height:1;text-transform:uppercase;margin-bottom:0.08in}}
.abio{{font-size:10.5pt;line-height:1.35;width:3.62in}}
.url{{position:absolute;left:{BX}in;top:8.4in;font-family:Arial;font-weight:700;font-size:11pt;letter-spacing:.04em;color:{NAVY}}}
</style></head><body>
{svg}
<div class="sub">Small daily habits for more energy, a healthier body, and a sharper mind, at work, at home, and for life.</div>
<div class="back">
<div class="quote">Small daily counts.<br>Big energy.</div>
<div class="rule"></div>
<p class="blurb">Count a few small things each day, right at your desk, on any shift, or working from home. No gym, no special gear, no big life change.</p>
<p class="blurb">The 18-week Logbook matches the My4MLife app week by week, so every page you fill is proof you showed up.</p>
<p class="blurb">You get more energy now and a sharper mind for life.</p>
</div>
<div class="dig">Don't lose your identity and your dignity while you still have a choice.</div>
<div class="author"><img src="{(D/'author-tj.jpg').as_uri()}" alt="Dr. TJ Mundheim"><div><div class="aname">Dr. TJ Mundheim</div><div class="abio">Founder of My4MLife and a former Texas Tech track-and-field record-holder. Author of <i>Begin with the End in Mind</i>, <i>Count Yourself Skinny</i>, and <i>The Uninsured Decade</i>. After more than thirty years in clinical practice, he still tests every habit on himself first.</div></div></div>
<div class="url">my4mlife.com/work/book</div>
</body></html>'''
(D/'full-cover-paperback-6x9.html').write_text(html)
pdf = D/'full-cover-paperback-6x9.pdf'
subprocess.run([CHROME,'--headless','--disable-gpu','--no-pdf-header-footer','--allow-file-access-from-files',
  f'--print-to-pdf={pdf}', (D/'full-cover-paperback-6x9.html').as_uri()],check=True,capture_output=True)
doc = fitz.open(pdf); p = doc[0]
print('pages', len(doc), 'size in', round(p.rect.width/72,3), round(p.rect.height/72,3), 'expected', W, H, '| spine', SPINE)
p.get_pixmap(dpi=150).save(D/'full-wrap-preview.png')
p.get_pixmap(dpi=150, clip=fitz.Rect(FX*72, 0, (FX+TRIM_W+BLEED)*72, H*72)).save(D/'front-thumbnail.png')
# Kindle 1600x2560: front trim at 1600x2400, teal fill top/bottom 80px
pix = p.get_pixmap(dpi=400, clip=fitz.Rect(FX*72, BLEED*72, (FX+TRIM_W)*72, (BLEED+TRIM_H)*72))
pix.save(D/'_front_tmp.png')
im = Image.open(D/'_front_tmp.png').convert('RGB').resize((1600, 2400), Image.LANCZOS)
can = Image.new('RGB', (1600, 2560), tuple(int(TEAL[i:i+2],16) for i in (1,3,5))); can.paste(im, (0, 80))
can.save(D/'wellness-at-work-kindle-cover.jpg', quality=95, dpi=(300,300))
(D/'_front_tmp.png').unlink()
