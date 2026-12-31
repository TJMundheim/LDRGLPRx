"""Build the Genesis 2027 patient-ed speaker deck(s) and presenter script.

Each slide is the corporate-approved PDF page, rendered as a full-bleed image so the
slides and colors match exactly. Speaker notes come from speaker_notes.json. The
"Watch patient video" buttons are restored as clickable links, and the title slide's
practice name, clinician and logo placeholders become editable text.

Usage (run with python3 -E, from any folder):
  python3 -E build_speaker_deck.py <corporate.pdf> <out_dir>
"""
import io
import json
import sys
from pathlib import Path

import fitz  # PyMuPDF
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu, Pt
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (Image, PageBreak, Paragraph, SimpleDocTemplate,
                                Spacer, Table, TableStyle)
from reportlab.lib import colors

HERE = Path(__file__).resolve().parent
NAVY = RGBColor(0x18, 0x39, 0x4F)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
RED = RGBColor(0xFF, 0x00, 0x00)
SLIDE_W, SLIDE_H = Emu(12192000), Emu(6858000)  # 13.333 x 7.5 in
PT = 12192000 / 960  # EMU per PDF point (PDF page is 960 x 540 pt)

VARIANTS = {
    "Genesis_2027_PatEd_Speaker_Version": {
        "name": "INSERT PRACTICE NAME HERE",
        "by": "Presented by [Clinician name]",
        "logo": "INSERT PRACTICE\nLOGO HERE",
        "placeholder": True,
    },
    "Genesis_2027_PatEd_FL_Eichten": {
        "name": "Joint Implant Surgeons of Florida",
        "by": "Presented by David E. Eichten, DO",
        "logo": "Joint Implant Surgeons\nof Florida",
        "placeholder": False,
    },
    "Genesis_2027_PatEd_FL_Thompson": {
        "name": "Joint Implant Surgeons of Florida",
        "by": "Presented by John Thompson, DO",
        "logo": "Joint Implant Surgeons\nof Florida",
        "placeholder": False,
    },
}


def box(x, y, w, h):
    return Emu(int(x * PT)), Emu(int(y * PT)), Emu(int(w * PT)), Emu(int(h * PT))


def add_text(slide, rect, lines, size, color, bold=True, center=False):
    tb = slide.shapes.add_textbox(*box(*rect))
    tf = tb.text_frame
    tf.word_wrap = True
    for m in ("margin_left", "margin_right", "margin_top", "margin_bottom"):
        setattr(tf, m, 0)
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        if center:
            from pptx.enum.text import PP_ALIGN
            p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = line
        r.font.name = "Aptos"
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
    return tb


def cover(slide, rect, rgb):
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, *box(*rect))
    shp.fill.solid()
    shp.fill.fore_color.rgb = rgb
    shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def title_overlays(slide, v):
    # Left navy panel: practice name + clinician (corporate placed these at x 51, y 67-109 pt).
    cover(slide, (44, 60, 470, 56), NAVY)
    col = RED if v["placeholder"] else RGBColor(0xE2, 0xD4, 0xB8)
    add_text(slide, (51, 66, 460, 24), [v["name"]], 17.3, col)
    add_text(slide, (51, 88, 460, 24), [v["by"]], 17.3, col if v["placeholder"] else WHITE)
    # Right white panel: logo placeholder (corporate text sat at x 628-895, y 342-420 pt).
    cover(slide, (600, 330, 330, 100), WHITE)
    lines = v["logo"].split("\n")
    add_text(slide, (580, 340, 360, 90), lines, 32 if v["placeholder"] else 26,
             RED if v["placeholder"] else NAVY, center=True)


def render(pdf):
    doc = fitz.open(pdf)
    pages = []
    for page in doc:
        pix = page.get_pixmap(dpi=200)
        jpg = pix.tobytes("jpeg", jpg_quality=90)
        links = [(l["uri"], l["from"]) for l in page.get_links() if l.get("uri")]
        pages.append((jpg, links))
    return pages


def build_pptx(pages, notes, v, out):
    prs = Presentation()
    prs.slide_width, prs.slide_height = SLIDE_W, SLIDE_H
    blank = prs.slide_layouts[6]
    for i, (jpg, links) in enumerate(pages):
        s = prs.slides.add_slide(blank)
        s.shapes.add_picture(io.BytesIO(jpg), 0, 0, SLIDE_W, SLIDE_H)
        seen = set()
        for uri, r in links:
            if uri in seen:
                continue
            seen.add(uri)
            hot = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, *box(r.x0, r.y0, r.width, r.height))
            hot.fill.background()
            hot.line.fill.background()
            hot.shadow.inherit = False
            hot.click_action.hyperlink.address = uri
        if i == 0:
            title_overlays(s, v)
        n = notes[i]
        s.notes_slide.notes_text_frame.text = n["say"]
    prs.save(out)


def build_script(pages, notes, out):
    st = ParagraphStyle("b", fontName="Helvetica", fontSize=11.5, leading=15.5, spaceAfter=7)
    h = ParagraphStyle("h", fontName="Helvetica-Bold", fontSize=14, leading=18,
                       textColor=colors.HexColor("#18394F"), spaceAfter=6)
    small = ParagraphStyle("s", fontName="Helvetica", fontSize=9, leading=12,
                           textColor=colors.HexColor("#6B6B6B"))
    doc = SimpleDocTemplate(str(out), pagesize=letter, leftMargin=0.6 * inch,
                            rightMargin=0.6 * inch, topMargin=0.5 * inch, bottomMargin=0.5 * inch,
                            title="Genesis 2027 Patient Education Event: Presenter Script")
    flow = [Paragraph("Roadmap To Health: Presenter Script (2027)", h),
            Paragraph("Corporate-approved 2027 slides, with what to say for each one. "
                      "Slide numbers in this script follow the deck's order (1 to 45); "
                      "the small numbers printed on the slides themselves are different.", small),
            Spacer(1, 10)]
    plan = [["Before guests arrive", ""],
            ["Test the TV or projector, sound and internet (the video buttons need it).", ""],
            ["Open the speaker deck in Presenter View so you see these notes.", ""],
            ["Hide the case slides you won't use (right-click, Hide Slide).", ""],
            ["Confirm who collects consult paperwork and the consult fee or offer.", ""],
            ["Run of show (keep the talk under 45 minutes)", ""],
            ["Practice manager welcome", "2 to 3 min, slide 1"],
            ["Host physician welcome and story", "5 to 7 min, slide 1"],
            ["Genesis talk", "about 25 min, slides 2 to 16"],
            ["3 to 5 case studies", "5 to 8 min, slides 17 to 35"],
            ["Videos QR, Q&A with the physician", "10 min, slides 36 to 37"],
            ["Close and private consultations", "slide 38"]]
    t = Table([[Paragraph(a, st), Paragraph(b, small)] for a, b in plan],
              colWidths=[4.9 * inch, 2.4 * inch])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#18394F")),
        ("BACKGROUND", (0, 5), (-1, 5), colors.HexColor("#18394F")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.HexColor("#CDB896")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    for row in (0, 5):
        t._cellvalues[row][0] = Paragraph(f'<font color="white"><b>{plan[row][0]}</b></font>', st)
    flow += [t, PageBreak()]
    for i, (jpg, _) in enumerate(pages):
        n = notes[i]
        flow.append(Paragraph(f"Slide {n['n']}: {n['title']}", h))
        from PIL import Image as PILImage
        small_buf = io.BytesIO()
        PILImage.open(io.BytesIO(jpg)).resize((1600, 900)).save(small_buf, "JPEG", quality=80)
        small_buf.seek(0)
        flow.append(Image(small_buf, width=7.3 * inch, height=7.3 * inch * 540 / 960))
        flow.append(Spacer(1, 8))
        for para in n["say"].split("\n\n"):
            esc = para.replace("&", "&amp;").replace("<", "&lt;").replace("\n", "<br/>")
            flow.append(Paragraph(esc, st))
        flow.append(PageBreak())
    doc.build(flow)


def main():
    pdf, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    notes = json.loads((HERE / "speaker_notes.json").read_text())["notes"]
    pages = render(pdf)
    assert len(pages) == len(notes) == 45, (len(pages), len(notes))
    for name, v in VARIANTS.items():
        build_pptx(pages, notes, v, out_dir / f"{name}.pptx")
    build_script(pages, notes, out_dir / "Genesis_2027_PatEd_Presenter_Script.pdf")
    print("built", sorted(p.name for p in out_dir.iterdir()))


if __name__ == "__main__":
    main()
