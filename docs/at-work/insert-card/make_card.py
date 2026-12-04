#!/usr/bin/env python3
"""Company insert-card generator. Usage: python3 make_card.py company.json [--sample]
Outputs out/<code>-card.pdf, out/<code>-front.png, -back.png, -preview.html"""
import json, re, sys, io, base64, shutil, html
from pathlib import Path
import qrcode
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import simpleSplit, ImageReader
import fitz

HERE = Path(__file__).parent
NAVY, GOLD, CREAM, GREY = HexColor("#0A1430"), HexColor("#C9A24B"), HexColor("#FAF7F0"), HexColor("#4A5568")
IN = 72; BLEED = 0.125 * IN; W, H = 4 * IN, 6 * IN; PW, PH = W + 2 * BLEED, H + 2 * BLEED
DEFAULT_NOTE = ("We want you to be sharp, strong, and well for the long run, not just at work but for "
    "all the years ahead. That is why we are giving you this book and a private way to look after your "
    "brain and body. Take a few minutes for yourself. You are worth it.")
TAG = "Don't lose your identity and your dignity while you still have a choice."
STEPS = ["Scan the code", "Take the free MindSpan assessment (about 7 minutes)",
         "Get your private Brain Risk Map and your company's step challenge"]
BAD = re.compile(r"fda|coming soon|\$\d|, ?DC\b", re.I)

def load(path):
    c = json.load(open(path))
    for k in ("code", "company", "leaderName", "leaderTitle"):
        if not str(c.get(k, "")).strip(): sys.exit(f"Config error: '{k}' is required")
    if not re.fullmatch(r"[a-z0-9-]{2,32}", c["code"]):
        sys.exit("Config error: code must be 2-32 chars of lowercase letters, digits, hyphens")
    c["placeholder"] = not str(c.get("note", "")).strip()
    if c["placeholder"]:
        c["note"] = DEFAULT_NOTE
        print("WARNING: no 'note' in config; using the DEFAULT placeholder note. Have the company's leader replace it.")
    if BAD.search(c["note"]): sys.exit("Config error: note contains disallowed wording (price, FDA, coming soon)")
    return c

def qr_img(url):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=2)
    q.add_data(url); q.make(fit=True)
    return q.make_image(fill_color="#0A1430", back_color="white").get_image()

def centered(c, text, y, font, size, color, maxw=None, lead=None):
    c.setFont(font, size); c.setFillColor(color)
    lines = simpleSplit(text, font, size, maxw) if maxw else [text]
    for l in lines:
        c.drawCentredString(PW / 2, y, l); y -= (lead or size * 1.25)
    return y

def draw(c, cfg, url, short):
    B = BLEED
    # FRONT
    c.setFillColor(CREAM); c.rect(0, 0, PW, PH, fill=1, stroke=0)
    c.setFillColor(NAVY); c.rect(0, PH - B - 1.45 * IN, PW, 1.45 * IN + B, fill=1, stroke=0)
    c.setFillColor(GOLD); c.rect(0, PH - B - 1.45 * IN - 3, PW, 3, fill=1, stroke=0)
    y = PH - B - 0.42 * IN
    centered(c, "A GIFT FROM", y, "Helvetica-Bold", 9, GOLD)
    size = 26
    while size > 14 and max(simpleSplit(cfg["company"], "Times-Bold", size, W - 0.7 * IN) and
          [c.stringWidth(l, "Times-Bold", size) for l in simpleSplit(cfg["company"], "Times-Bold", size, W - 0.7 * IN)]) > W - 0.7 * IN or \
          len(simpleSplit(cfg["company"], "Times-Bold", size, W - 0.7 * IN)) > 2: size -= 1
    centered(c, cfg["company"], y - 0.38 * IN, "Times-Bold", size, white, W - 0.7 * IN, size * 1.15)
    # note
    ny = PH - B - 1.45 * IN - 0.38 * IN
    ny = centered(c, cfg["note"], ny, "Times-Italic", 10.5, NAVY, W - 0.8 * IN, 14)
    ny -= 4
    centered(c, cfg["leaderName"], ny, "Times-Bold", 10.5, NAVY)
    centered(c, cfg["leaderTitle"] + ", " + cfg["company"], ny - 13, "Helvetica", 8, GREY, W - 0.6 * IN)
    # QR
    qs = 1.6 * IN; qx = (PW - qs) / 2; qy = B + 0.5 * IN
    c.drawImage(ImageReader(qr_img(url)), qx, qy, qs, qs)
    centered(c, short, qy - 0.17 * IN, "Helvetica-Bold", 8.5, NAVY)
    c.showPage()
    # BACK
    c.setFillColor(NAVY); c.rect(0, 0, PW, PH, fill=1, stroke=0)
    y = PH - B - 0.55 * IN
    centered(c, "My4MLife", y, "Times-Bold", 26, white)
    c.setFillColor(GOLD); c.rect(PW / 2 - 24, y - 14, 48, 2, fill=1, stroke=0)
    y -= 0.62 * IN
    centered(c, "Three easy steps", y, "Helvetica-Bold", 9, GOLD); y -= 0.38 * IN
    for i, s in enumerate(STEPS, 1):
        c.setFillColor(GOLD); c.circle(B + 0.45 * IN, y + 3.5, 10, fill=1, stroke=0)
        c.setFillColor(NAVY); c.setFont("Helvetica-Bold", 11); c.drawCentredString(B + 0.45 * IN, y, str(i))
        c.setFillColor(white); c.setFont("Helvetica", 11)
        lines = simpleSplit(s, "Helvetica", 11, W - 1.2 * IN)
        for l in lines: c.drawString(B + 0.8 * IN, y, l); y -= 14
        y -= 14
    y -= 0.1 * IN
    c.setFillColor(GOLD); c.rect(B + 0.6 * IN, y + 8, W - 1.2 * IN, 0.75, fill=1, stroke=0)
    y -= 12
    y = centered(c, "Your employer never sees your data. You own your account.", y, "Helvetica-Bold", 10.5, white, W - 0.9 * IN, 14)
    c.setFillColor(GOLD); c.setFont("Times-Italic", 11.5)
    ty = B + 0.85 * IN
    centered(c, TAG, ty, "Times-Italic", 11.5, GOLD, W - 0.9 * IN, 15)
    centered(c, "my4mlife.com", B + 0.35 * IN, "Helvetica", 8, HexColor("#AAB3C5"))
    c.showPage()

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    cfg = load(sys.argv[1]); code = cfg["code"]
    url = f"https://www.my4mlife.com/work/join?org={code}&src=book-{code}"
    short = f"my4mlife.com/work/join?org={code}"
    out = HERE / "out"; out.mkdir(exist_ok=True)
    pdf = out / f"{code}-card.pdf"
    c = canvas.Canvas(str(pdf), pagesize=(PW, PH)); c.setTitle(f"My4MLife insert card - {cfg['company']}")
    c.setTrimBox((BLEED, BLEED, BLEED + W, BLEED + H)) if hasattr(c, "setTrimBox") else None
    draw(c, cfg, url, short); c.save()
    doc = fitz.open(pdf)
    for i, n in enumerate(("front", "back")):
        doc[i].get_pixmap(dpi=300).save(out / f"{code}-{n}.png")
    buf = io.BytesIO(); qr_img(url).save(buf, "PNG"); qb = base64.b64encode(buf.getvalue()).decode()
    e = html.escape
    warn = '<p style="background:#fde68a;padding:8px;max-width:4in">Preview only: default placeholder note in use. Replace it with the leader\'s own words.</p>' if cfg["placeholder"] else ""
    (out / f"{code}-preview.html").write_text(f"""<!doctype html><meta charset=utf-8><title>Card preview - {e(cfg['company'])}</title>
<body style="font-family:Georgia,serif;background:#ddd;padding:16px">{warn}
<div style="width:4in;height:6in;background:#FAF7F0;text-align:center;margin-bottom:16px;position:relative;overflow:hidden">
<div style="background:#0A1430;color:#fff;padding:.3in .3in .25in;height:1.0in"><small style="color:#C9A24B;letter-spacing:2px">A GIFT FROM</small><h1 style="margin:.1in 0;font-size:24px">{e(cfg['company'])}</h1></div>
<p style="font-style:italic;color:#0A1430;padding:0 .4in;font-size:14px">{e(cfg['note'])}</p>
<b style="color:#0A1430">{e(cfg['leaderName'])}</b><br><small style="font-family:sans-serif">{e(cfg['leaderTitle'])}, {e(cfg['company'])}</small><br>
<img src="data:image/png;base64,{qb}" width=120 style="margin-top:12px"><br><b style="font-family:sans-serif;font-size:12px">{e(short)}</b></div>
<div style="width:4in;height:6in;background:#0A1430;color:#fff;text-align:center;font-family:sans-serif;padding:.3in;box-sizing:border-box">
<h1 style="font-family:Georgia,serif">My4MLife</h1><ol style="text-align:left;line-height:1.6">{''.join(f'<li>{e(s)}</li>' for s in STEPS)}</ol>
<p><b>Your employer never sees your data. You own your account.</b></p><p style="color:#C9A24B;font-family:Georgia,serif;font-style:italic">{e(TAG)}</p></div></body>""")
    if "--sample" in sys.argv:
        for n in (f"{code}-card.pdf", f"{code}-front.png", f"{code}-back.png"): shutil.copy(out / n, HERE / "sample" / n)
    print("Built", pdf, "\nQR:", url)
main()
