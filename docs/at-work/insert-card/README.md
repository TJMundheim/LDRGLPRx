# Company insert card (My4MLife at Work)

A 4 x 6 in postcard that slips inside each copy of *Still You* a company buys. Front: "A gift from [Company]", a note from the leader, and the company's QR code. Back: three steps, the privacy line, and the tagline.

## Make a card (one command)

1. Copy `test-co.json` to `yourcompany.json` and edit it:

```json
{
  "code": "acme",
  "company": "Acme Co",
  "leaderName": "Pat Rivera",
  "leaderTitle": "President",
  "note": "Our people are why we are here. We want you sharp and well for many years to come. Take a few minutes for yourself."
}
```

2. Run:

```
python3 make_card.py yourcompany.json
```

Files appear in `out/` (not committed): `acme-card.pdf` (page 1 front, page 2 back), `acme-front.png`, `acme-back.png`, `acme-preview.html`. Add `--sample` to also copy the PDF and PNGs into `sample/`.

Rules: `code` is 2-32 lowercase letters, digits or hyphens (checked). `note` is 2-4 sentences from the leader; if left out, a warm default note is used and the script prints a WARNING. The default is a placeholder: the company should replace it with its leader's own words before printing. The note may not contain prices, "FDA", or "coming soon".

The QR code points to `https://www.my4mlife.com/work/join?org=CODE&src=book-CODE`; the short URL `my4mlife.com/work/join?org=CODE` is printed under it.

## Print specs

- Trim size: 4 x 6 in portrait. PDF page size: 4.25 x 6.25 in (0.125 in bleed on every side; the TrimBox is set).
- Background color runs through the bleed. Keep text 0.25 in or more inside trim (it is).
- 2 pages: front, back (print double-sided, flip on the long edge).
- Fonts are standard PDF fonts (Times, Helvetica). Colors: navy, gold, cream. Suggested stock: 100 lb+ cover, matte.
- Fits inside a 6 x 9 in book. Test-scan a printed proof with a phone before a full run.

## Tools used

Python 3 with `qrcode`, `reportlab`, `PIL`, `fitz` (PyMuPDF) already installed; no other installs needed.
