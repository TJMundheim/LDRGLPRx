"""Build the Genesis patient-event media package as Word documents.

media_package.md is the single source. {{KEY}} placeholders are filled per variant:
  generic  -> bracketed blanks any practice can fill in (Find and Replace)
  florida  -> Joint Implant Surgeons of Florida, Jan 19-21, 2027

Usage: python3 -E build_media_package.py <out_dir>
"""
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

HERE = Path(__file__).resolve().parent
NAVY = RGBColor(0x18, 0x39, 0x4F)
GOLD = RGBColor(0xA8, 0x8B, 0x5A)
FONT = "Aptos"

GENERIC_CALENDAR = """| When | Social media | Print, radio and community | Email, phone and text |
|---|---|---|---|
| 45 days before | Post 1 (save the date). Create the Facebook Event | Call papers for ad deadlines. Send the community partner invite. Flyer up in the lobby | Front desk starts inviting every caller and check-out |
| 30 days before | Post 2. Film and post the 30-second video | Send the press release and calendar listings | Email #1 |
| 21 days before | Post 3 | Print ads start running | |
| 20 days before | | | Email #2 |
| 14 days before | Post 4 (meet your host). Share the Facebook Event again | Radio spot and announcements | |
| 10 days before | Post 5 (caregivers) | | Email #3 |
| 7 days before | Post 6 and the "three questions" video | | 7-day text to everyone registered |
| 2 days before | Post 7 (last call) and the 15-second video | | |
| Day before | Story: "Tomorrow!" | | Email #4 (it says "tomorrow," so send it the day before). Reminder calls and texts |
| Day of | Post 8 (tonight) and Stories | | Day-of text |
| Day after | Post 9 (thank you) | | Thank-you email |
| 5 days after | | | 5-day follow-up email |
| 30 days after | | | 30-day follow-up email |"""

FL_EVENTS = [
    ("Fort Myers", "Tuesday, January 19", "Tue., Jan. 19", "6 pm",
     "Performance Health Surgery Center, 9500 Gulf Research Ln.", "Dr. Eichten"),
    ("Naples", "Wednesday, January 20", "Wed., Jan. 20", "7 pm",
     "1020 Crosspointe Dr., Suite 110", "Dr. Eichten"),
    ("Cape Coral", "Thursday, January 21", "Thu., Jan. 21", "6 pm",
     "657 Del Prado Blvd. S.", "Dr. Thompson"),
]

FL_CALENDAR = """| Date (2027) | Social media | Print, radio and community | Email, phone and text |
|---|---|---|---|
| Mon., Jan. 4 | Post 1 (save the date). Create one Facebook Event per location | Call papers for deadlines. Send the community partner invite. Flyers up in all three offices | Front desk starts inviting every caller and check-out |
| Tue., Jan. 5 | | | Email #1 |
| Wed. or Thu., Jan. 6 or 7 | Film the 30-second videos (Dr. Eichten and Dr. Thompson) | Touch-base call with Genesis | |
| Thu., Jan. 7 | Post 2 and the 30-second video | Send the press release and calendar listings | |
| Sat., Jan. 9 | Post 3 | | Email #2 |
| Mon., Jan. 11 | Post 4 (meet your hosts). Post FL-A | Print ads run the week of Jan. 11 | |
| Tue., Jan. 12 | Post 5 (caregivers) | Radio spot and announcements | Email #3. 7-day text to everyone registered |
| Wed., Jan. 13 | Post 6 and the "three questions" video. Post FL-B | | |
| Fri., Jan. 15 | Post 7 (last call) and the 15-second video | | Reminder calls for Fort Myers (the office may be closed Mon., Jan. 18 for Martin Luther King Jr. Day) |
| Mon., Jan. 18 | Story: "Tomorrow in Fort Myers!" | | Email #4 and texts to Fort Myers registrants |
| Tue., Jan. 19 | Post 8 for Fort Myers | Fort Myers event, 6 pm | Day-before calls, Email #4 and texts for Naples |
| Wed., Jan. 20 | Post 8 for Naples | Naples event, 7 pm | Day-before calls, Email #4 and texts for Cape Coral |
| Thu., Jan. 21 | Post 8 for Cape Coral | Cape Coral event, 6 pm | |
| Fri., Jan. 22 | Post 9 (thank you) | | Thank-you email to all three groups |
| Wed., Jan. 27 | | | 5-day follow-up email |
| Fri., Feb. 19 | | | 30-day follow-up email |"""

FL_SECTION = """# 12. Southwest Florida notes

## The three evenings

| Location | Date and time | Address | Host |
|---|---|---|---|
| Fort Myers | Tuesday, January 19, 2027, 6 pm | Performance Health Surgery Center, 9500 Gulf Research Ln., Fort Myers, FL 33912 | Dr. David E. Eichten, DO |
| Naples | Wednesday, January 20, 2027, 7 pm | 1020 Crosspointe Dr., Suite 110, Naples, FL 34110 | Dr. David E. Eichten, DO |
| Cape Coral | Thursday, January 21, 2027, 6 pm | 657 Del Prado Blvd. S., Cape Coral, FL 33990 | Dr. John Thompson, DO |

Note that Naples starts at 7 pm, not 6. The practice's website lists the surgery center on the 3rd floor of the Mutual of Omaha Bank building; please confirm the entrance, floor and parking for the reminder calls.

## Use the season

January is peak season in Southwest Florida. Seasonal residents are in town, and many live in 55+ communities, golf and country clubs, and neighborhoods with active pickleball groups. That makes community calendars, HOA and club newsletters, Nextdoor and local Facebook groups worth more than usual this month.

## Local outlets to call this week

Ask each one for its community calendar, its health or senior section, and its ad deadline (weeklies often need copy 7 to 10 days ahead).
- Naples Daily News
- The News-Press (Fort Myers)
- Cape Coral Breeze
- Florida Weekly
- HOA and community magazines, 55+ community newsletters, and senior centers near each location
- Church bulletins near each office

## Two extra posts for this area

### Post FL-A: The active life (around Jan. 11)

Suggested image: a pickleball court, a golf course or a beach walk.

> Southwest Florida is made for an active life: pickleball, golf, beach walks, a day on the boat with the grandkids.
>
> For many people, a nagging joint, an old injury or a slow recovery gets in the way. If you'd like to understand the newest options, join Dr. David Eichten, Dr. John Thompson and Genesis Regenerative for a free evening, Roadmap To Health.
>
> 📍 Fort Myers · Tue., Jan. 19 · 6 pm
> 📍 Naples · Wed., Jan. 20 · 7 pm
> 📍 Cape Coral · Thu., Jan. 21 · 6 pm
>
> Seating is limited. Call (239) 337-2003.
>
> #SWFL #Pickleball #RegenerativeMedicine #NaplesFL #FortMyers #CapeCoral

### Post FL-B: Here for the season? (around Jan. 13)

Suggested image: a sunny Florida street or the beach.

> Here for the season? You're welcome too.
>
> Our free Roadmap To Health evenings are open to the whole community, including seasonal residents. Learn about the newest options in regenerative medicine, ask your questions, and bring a family member.
>
> 📍 Fort Myers · Tue., Jan. 19 · 6 pm
> 📍 Naples · Wed., Jan. 20 · 7 pm
> 📍 Cape Coral · Thu., Jan. 21 · 6 pm
>
> Reserve your seat: (239) 337-2003
>
> #SWFL #Snowbirds #RegenerativeMedicine #NaplesFL #FortMyers #CapeCoral

## Dr. Thompson's video

Dr. Thompson hosts Cape Coral, so film a second 30-second video with his name. Use the same script and change two lines: "Hi, I'm Dr. John Thompson with Joint Implant Surgeons of Florida," and "Join me Thursday, January 21, at 6 pm at our Cape Coral office, 657 Del Prado Boulevard South."

## Your invitation emails

The 30- and 20-day email dates have already passed for these events, so the calendar above sends Emails #1 to #4 closer together. Two small fixes before sending:
- Emails #1 to #4: list all three evenings in Event Details, or send each location's list only its own evening.
- Email #2 says "15+ clinical specialties" and "70+ patient healthcare concerns." The 2027 slides say 20+ and 75+, so change those two numbers to match.
"""


def fl_vals():
    post = ["Three evenings, three locations. Pick the one closest to you:"] + [
        f"📍 {c} · {d} · {t} · {a} (with {h})" for c, _, d, t, a, h in FL_EVENTS]
    printed = [f"{c.upper()} · {full} · {t} · {a}" for c, full, _, t, a, _ in FL_EVENTS]
    short = " · ".join(f"{c} {d.split(', ')[1]}, {t}" for c, _, d, t, _, _ in FL_EVENTS)
    email = [f"• {c}: {full}, {t}, {a} (hosted by {h})" for c, full, _, t, a, h in FL_EVENTS]
    inline = "; ".join(f"{c}, {d}, {t}, {a}" for c, _, d, t, a, _ in FL_EVENTS)
    when = ("We're holding it three times: Tuesday, January 19 in Fort Myers at 6, "
            "Wednesday, January 20 in Naples at 7, and Thursday, January 21 in Cape Coral at 6.")
    return {
        "INTRO_NOTE": "Customized for Joint Implant Surgeons of Florida: three evenings, January 19, 20 and 21, 2027. "
                      "The details are filled in. Anything still in [brackets] needs the practice's input. "
                      "Before posting, please confirm the RSVP phone number and whether the practice has an RSVP link.",
        "FILL_NOTE": "These details are already filled in throughout the package. Please check them with the practice.",
        "PRACTICE": "Joint Implant Surgeons of Florida",
        "DOCTORS": "Dr. David E. Eichten, DO (Fort Myers and Naples) and Dr. John Thompson, DO (Cape Coral)",
        "DOCTORS_SHORT": "Dr. David Eichten, Dr. John Thompson",
        "DOCTOR_LEAD": "Dr. David Eichten",
        "DOCTOR_BLURB": "Dr. David E. Eichten, DO, is an orthopedic surgeon with Joint Implant Surgeons of Florida, "
                        "specializing in robotic total joint replacement and arthroscopy of the hip, knee and shoulder. "
                        "He hosts our Fort Myers and Naples evenings, and Dr. John Thompson, DO, hosts Cape Coral.",
        "EVENTS_INLINE": inline,
        "EVENTS_POST": "\n".join(post),
        "EVENTS_PRINT": "\n".join(printed),
        "EVENTS_PRINT_SHORT": short,
        "EVENTS_SHORTEST": short,
        "EVENTS_EMAIL": "\n".join(email),
        "EVENTS_TONIGHT": "[Keep only tonight's line]\n" + "\n".join(
            f"📍 {c}: {t}, {a} ({d})" for c, _, d, t, a, _ in FL_EVENTS) + "\nDoors open 15 minutes early.",
        "FIRST_DATE": "January 19, 20 and 21",
        "FIRST_DATE_SHORT": "Jan. 19–21",
        "VIDEO_WHEN": when,
        "VIDEO_SOON": "January 19 to 21 in Fort Myers, Naples and Cape Coral",
        "VIDEO_WHEN_SHORT": "January 19 to 21 in Fort Myers, Naples and Cape Coral.",
        "RADIO_WHEN": "It's Tuesday, January 19 in Fort Myers, Wednesday, January 20 in Naples, "
                      "and Thursday, January 21 in Cape Coral.",
        "PR_DATELINE": "FORT MYERS, Fla., [release date] —",
        "PR_EVENTS": "The free events take place at three locations:\n" + "\n".join(
            f"• {full}, 2027, {t}: {a}, {c}, hosted by {h}" for c, full, _, t, a, h in FL_EVENTS),
        "PR_QUOTE": "Our patients often ask whether there's anything else they can try. This evening is about giving "
                    "them clear, honest information so they can make informed decisions with their clinician",
        "ABOUT_PRACTICE": "Joint Implant Surgeons of Florida is an orthopedics and spine practice serving Southwest "
                          "Florida, with offices in Fort Myers, Naples and Cape Coral. [Practice to confirm or edit.]",
        "DOCTOR_SIGN": "Dr. Eichten, Dr. Thompson and the Team at Joint Implant Surgeons of Florida",
        "HASHTAGS": "#RegenerativeMedicine #RoadmapToHealth #FortMyers #NaplesFL #CapeCoral #SWFL",
        "RSVP_PHONE": "(239) 337-2003",
        "RSVP_LINK": "[RSVP link, if the practice has one]",
        "RSVP_LINK_POST": "",
        "WEBSITE": "jointimplant.com",
        "CALENDAR": FL_CALENDAR,
        "FLORIDA_SECTION": FL_SECTION,
    }


def generic_vals():
    return {
        "INTRO_NOTE": "",
        "FILL_NOTE": "Every piece in this package uses the same details. Fill them in here, then use Find and Replace "
                     "(Ctrl+H, or Cmd+Shift+H on a Mac) to swap each bracket for your details everywhere at once.",
        "PRACTICE": "[Practice name]",
        "DOCTORS": "[Dr. Name(s)]",
        "DOCTORS_SHORT": "Dr. [Name]",
        "DOCTOR_LEAD": "Dr. [Name]",
        "DOCTOR_BLURB": "Dr. [Name] has practiced [specialty] in [city] for [number] years. [One sentence on why the "
                        "doctor added regenerative medicine.]",
        "EVENTS_INLINE": "[Day, Month Date], [time], at [location and address]",
        "EVENTS_POST": "📅 [Day, Month Date]\n🕕 [Time]\n📍 [Location, street address, city]",
        "EVENTS_PRINT": "[DAY, MONTH DATE] · [TIME]\n[Location, street address, city]",
        "EVENTS_PRINT_SHORT": "[Day, Month Date] · [Time] · [Location]",
        "EVENTS_SHORTEST": "[Month Date], [time], [location]",
        "EVENTS_EMAIL": "Date: [Day, Month Date]\nTime: [Time]\nLocation: [Location and address]",
        "EVENTS_TONIGHT": "[Time] at [location]. Doors open 15 minutes early.",
        "FIRST_DATE": "[Day, Month Date]",
        "FIRST_DATE_SHORT": "[Month Date]",
        "VIDEO_WHEN": "It's [day, month date] at [time], at [location].",
        "VIDEO_SOON": "[this Thursday at 6]",
        "VIDEO_WHEN_SHORT": "[day, month date].",
        "RADIO_WHEN": "It's [day, month date] at [time], at [location].",
        "PR_DATELINE": "[CITY, State], [release date] —",
        "PR_EVENTS": "The event takes place [day, month date], at [time], at [location and address].",
        "PR_QUOTE": "Our patients often ask whether there's anything else they can try. This evening is about giving "
                    "them clear, honest information so they can make informed decisions with their clinician",
        "ABOUT_PRACTICE": "[One or two sentences about your practice, its specialties and locations.]",
        "DOCTOR_SIGN": "Dr. [Name] and Team",
        "HASHTAGS": "#RegenerativeMedicine #RoadmapToHealth #[YourCity] #[YourPractice]",
        "RSVP_PHONE": "[RSVP phone]",
        "RSVP_LINK": "[RSVP link]",
        "RSVP_LINK_POST": "or [RSVP link]",
        "WEBSITE": "[website]",
        "CALENDAR": GENERIC_CALENDAR,
        "FLORIDA_SECTION": "",
    }


def fill(md, vals):
    out = []
    for line in md.splitlines():
        for k, v in vals.items():
            tok = "{{" + k + "}}"
            if tok in line:
                if line.startswith("> ") and "\n" in v:
                    v = v.replace("\n", "\n> ")
                line = line.replace(tok, v)
        out.extend(line.split("\n"))
    text = "\n".join(out)
    left = re.findall(r"\{\{[A-Z_]+\}\}", text)
    assert not left, left
    return re.sub(r"  +", " ", text).replace(" \n", "\n")


def shade(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tcPr.append(shd)


def borders(table, left_only=False):
    tbl = table._tbl
    tblPr = tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{edge}")
        if left_only and edge != "left":
            e.set(qn("w:val"), "nil")
        else:
            e.set(qn("w:val"), "single")
            e.set(qn("w:sz"), "24" if left_only else "4")
            e.set(qn("w:color"), "CDB896" if left_only else "CDB896")
        b.append(e)
    tblPr.append(b)


def runs(par, text, size=11, color=None, bold=False):
    parts = re.split(r"(\*\*[^*]+\*\*)", text)
    for p in parts:
        if not p:
            continue
        b = p.startswith("**")
        r = par.add_run(p.strip("*") if b else p)
        r.font.name = FONT
        r.font.size = Pt(size)
        r.bold = bold or b
        if color:
            r.font.color.rgb = color


def build_docx(text, out, title_line):
    doc = Document()
    sec = doc.sections[0]
    sec.left_margin = sec.right_margin = Inches(0.9)
    sec.top_margin = sec.bottom_margin = Inches(0.8)
    st = doc.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(11)
    st.paragraph_format.space_after = Pt(6)
    footer = sec.footer.paragraphs[0]
    runs(footer, "Roadmap To Health · Patient Education Event Media Package · Genesis Regenerative", 8,
         RGBColor(0x80, 0x80, 0x80))

    lines = text.splitlines()
    i = 0
    first_h1 = True
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1
            continue
        if ln.startswith("# "):
            if not first_h1:
                doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
            if first_h1:
                # cover band
                t = doc.add_table(rows=1, cols=1)
                c = t.rows[0].cells[0]
                shade(c, "18394F")
                p = c.paragraphs[0]
                p.paragraph_format.space_before = Pt(18)
                runs(p, "GENESIS REGENERATIVE", 10, RGBColor(0xCD, 0xB8, 0x96), True)
                p2 = c.add_paragraph()
                runs(p2, ln[2:], 26, RGBColor(0xFF, 0xFF, 0xFF), True)
                if i + 1 < len(lines) and lines[i + 1].startswith("## "):
                    p3 = c.add_paragraph()
                    runs(p3, lines[i + 1][3:], 16, RGBColor(0xE2, 0xD4, 0xB8))
                    i += 1
                p4 = c.add_paragraph()
                p4.paragraph_format.space_after = Pt(18)
                runs(p4, title_line, 11, RGBColor(0xE5, 0xEC, 0xEE))
                doc.add_paragraph()
                first_h1 = False
                i += 1
                continue
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(10)
            runs(p, ln[2:], 20, NAVY, True)
            i += 1
            continue
        if ln.startswith("## "):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.keep_with_next = True
            runs(p, ln[3:], 14, NAVY, True)
            i += 1
            continue
        if ln.startswith("### "):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.keep_with_next = True
            runs(p, ln[4:], 12, GOLD, True)
            i += 1
            continue
        if ln.startswith(">"):
            block = []
            while i < len(lines) and lines[i].startswith(">"):
                block.append(lines[i][2:] if lines[i].startswith("> ") else "")
                i += 1
            t = doc.add_table(rows=1, cols=1)
            borders(t, left_only=True)
            c = t.rows[0].cells[0]
            shade(c, "F5F3ED")
            first = True
            for b in block:
                p = c.paragraphs[0] if first else c.add_paragraph()
                first = False
                p.paragraph_format.space_after = Pt(2)
                runs(p, b, 11)
            doc.add_paragraph().paragraph_format.space_after = Pt(2)
            continue
        if ln.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                cells = [x.strip() for x in lines[i].strip().strip("|").split("|")]
                if not all(set(x) <= set("-: ") for x in cells):
                    rows.append(cells)
                i += 1
            t = doc.add_table(rows=len(rows), cols=len(rows[0]))
            t.alignment = WD_TABLE_ALIGNMENT.CENTER
            borders(t)
            for r, row in enumerate(rows):
                for cidx, val in enumerate(row):
                    cell = t.rows[r].cells[cidx]
                    p = cell.paragraphs[0]
                    if r == 0:
                        shade(cell, "18394F")
                        runs(p, val, 10, RGBColor(0xFF, 0xFF, 0xFF), True)
                    else:
                        if r % 2 == 0:
                            shade(cell, "F5F3ED")
                        runs(p, val, 10, bold=(cidx == 0))
            doc.add_paragraph()
            continue
        if ln.startswith("- "):
            p = doc.add_paragraph(style="List Bullet")
            runs(p, ln[2:], 11)
            i += 1
            continue
        p = doc.add_paragraph()
        runs(p, ln, 11)
        i += 1
    doc.save(out)


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    md = (HERE / "media_package.md").read_text()
    build_docx(fill(md, generic_vals()), out / "Genesis_2027_Event_Media_Package.docx",
               "Ready-to-use social posts, print ads, scripts and follow-up emails for any practice.")
    build_docx(fill(md, fl_vals()), out / "Genesis_2027_Event_Media_Package_JISF_Florida.docx",
               "Joint Implant Surgeons of Florida · Fort Myers Jan. 19 · Naples Jan. 20 · Cape Coral Jan. 21, 2027")
    print("ok")


if __name__ == "__main__":
    main()
