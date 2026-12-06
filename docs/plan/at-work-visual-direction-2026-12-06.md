# My4MLife at Work: visual direction

**Prepared 2026-12-06 for Dr. TJ.** Your question: how does /work look next to the competitors, what does the research say about colour, typeface and font size, and should we go a different route?

**What this covers.** We read the current /work code, then pulled the HTML and style sheets of 22 competitor sites and looked at their hero photos. Then we checked the research. Nothing on the website was changed.

**How to read the evidence grades.**
- **Strong:** repeated controlled studies, standards bodies, or physiology.
- **Moderate:** one or two decent peer-reviewed studies, or large surveys.
- **Weak:** single tests, vendor-funded data, or small samples.
- **Folklore:** widely repeated claims with no real study behind them.

---

## 1. Verdict

/work looks serious and distinctive. It does not look like a wellness app, and nobody else in this market uses navy and gold, so the colours are already ours. But next to the field it looks **unfinished and hard to read for the people we are selling to**:
- **No people.** There is not one photo on the page.
- **No proof.** No logos, no seals, no real numbers, only a sample report.
- **A failing main button.** The "Start your free pilot now" button is the consumer site's teal-green with white text. That scores 2.5:1 contrast, below the legal-accessibility floor of 4.5:1.
- **Small text.** Body text is 16px at about 80 characters a line. The better-funded competitors (Spring, Hinge, Unmind, Calm) have moved to 18px.
- **Grey text that fails.** The grey used for intro text (#718096) scores 4.0:1, also a fail.
- **Our headline font is BetterBrain's.** Playfair Display is exactly what BetterBrain, our closest brain-health competitor, uses.

The problem is not navy and gold. The fixes are readability, people, proof and one button colour. Those are not matters of taste: they are fails we can measure.

---

## 2. The competitors

### 2a. Visual matrix

Data comes from each site's own HTML and CSS, pulled 2026-12-06. Ages are visual estimates. "n/a" means we could not check it. Woliba and Sword blocked automated access, and we found no live Wellness360 site at its usual domains, so all three are left out.

| Vendor | Type (headline / body) | Main colours | Main button | Body size | Hero visual (who) | Hero headline (words) | Main call to action | Proof on home page | Feel |
|---|---|---|---|---|---|---|---|---|---|
| **My4MLife at Work** | Playfair Display / Inter | Navy #0a1628, gold #d4af5a, teal-green #00b894 | Teal-green pill, white text (2.5:1, fails) | 16px | Dark navy gradient, no image, no people | 13 | Start your free pilot now + Talk to our team | None real (sample report only) | Serious, private-bank, text-heavy |
| NeuroAcademy (Sherzai) | Lora / Plus Jakarta Sans | Navy-teal #1E3A4A, orange #F97316 | Orange gradient pill | 17px | Abstract arcs + client quote card, no people | 10 | Book a Discovery Call | 14-logo marquee, JP Morgan quote, price "from $5,000" | Warm, editorial, physician-led |
| BetterBrain | **Playfair Display** / Satoshi | Deep teal #004253, cream #FFFDF8, cyan | Teal #008BA1 | 16px | Woman ~55–60 with a lab-value chip (home page); video (employer page) | 6 | Get BetterBrain at No Cost | JAMA/CNN, named advisors, no logos | Clinical-modern, consumer health tech |
| GoMo Health | Crimson Pro / Sofia Pro | Greens #64BE5A, #05322D, mint | Lime #A5E65F, dark text | 14px | Text-message phone mock-up, no people | 11 | See It in Action | ~14 logos, HITRUST, stats | Friendly, healthcare-comms |
| CogniFit | Roboto | Navy #151848, indigo glow, blue | Blue gradient pill with glow | 14px | Dark sci-fi hero, illustrated male heads across the lifespan | 11 | Start now + I'm a professional | TIME badge, user counter | Techy, busy |
| Total Brain (SonderMind) | Arte Gra Sans / Raleway | Lime #B2DD4C, grey | White outline pill | 14px | Slider of app screens | 13 | Request free trial / Watch video | Stats, ~10 logos | Dated WordPress |
| CoreHealth | Poppins / Lato | Magenta #DD00A5, cyan #00C3E3 | Magenta (white in hero) | n/a | Stock video + phone app | 4 | Book A Demo | ISO 27001 badge, ~11 partner logos | Bright SaaS |
| Wellable | Averta | Navy #1B1D35, orange #F47920 | Orange (likely) | 16px | Phone UI on colour blobs, avatars | ~6 (rotating word) | Book Demo | 9 logos, G2 badges | Playful, gamified |
| Unmind | "Affairs" (custom serif) / Inter | Near-black #0d0300, yellow, lime | Near-black pill | 18px | Abstract yellow, type only | 6 | Speak to a human | Logo strip, ISO 27001, ROI calculator | Editorial, magazine |
| Headspace for Orgs | Apercu | Warm white #faf8f4, blue #0061ef, orange | Blue pill | 16px | Woman ~30s in a collage of app cards and the mascot | 6 | Request a demo + Explore | Logo strip, research section | Friendly, playful, very branded |
| MindWell U | Poppins | Sky-photo teal | n/a | n/a | Sky photo, no people | 3 | Free Trial for Workplaces / Individuals | Stats images, testimonials | Spa-like template |
| Personify Health | National Condensed / Inter | Sea teal #003C44, sand #F3F0E7, yellow #FFCB12 | Teal outline pill with arrow | ~16–20px | Phone video, product UI | 7 | Request a demo | ~4 logos, Dow case study | Earthy-corporate benefits |
| Castlight | Lato | Electric indigo #2A27D8, lavender | Indigo pill | n/a | Black woman ~40–45 with phone + floating app cards | 5 | Request a demo | Stats, Trust Center link | Corporate health IT |
| Wellhub | NaN Holo Condensed / Inter | Pink-red #D8385E, cream #FBF8EC, plum | Pink-red pill | 16px | Woman late 20s–30s in a gym, full bleed | 7 | Get started | ~22 logos, research | Energetic fitness brand |
| YuMuuv | System fonts | Blue #0066ee, navy | Blue, slightly rounded | n/a | App screenshot collage | 4 | Book a demo + Pricing | G2 Leader, SOC 2 text, "1,300+ teams" | Practical template SaaS |
| Calm Health | Figtree | Blue #00458e, sky gradient | Purple-blue gradient | 18px lead | Woman ~30s with eyes closed, app cards | 7 | Request a demo | Engagement stats, police-department story | Soft wellness app |
| Lyra Health | Rethink Sans + Instrument Serif italic | Cream #f7f6f5, blue #004ec3, yellow | Blue (black in header) | 16px | Woman late 20s–30s with phone, blue sky | 8 | Request a quote + Take a tour | 8 logos, $4,800 savings, 97% / 98% stats | Warm, premium, editorial |
| Spring Health | Muoto / GT Standard | Neon mint #8dff9d, deep green #01382e | Mint, dark-green text | 18px | Dark-graded photo, mother ~30s with kids in a kitchen | 6 | Find your therapist | 20 insurer and employer logos, "170M covered" | Cinematic consumer brand |
| Hinge Health | Brown / DM Sans | Forest #0a2114, lime #cffb4e | White on dark, turns lime | 18px | Full-bleed video; og image is a woman ~30s | 7 | Check eligibility + Request business demo | 16 logos, "3,270+ employers", FDA-cleared, count-up stats | Big, tech-forward, medical device |
| Omada Health | GT Super (serif) / Centra | Teal #003e48, orange #e85a2e | Orange | n/a | Video (home); woman ~50s at a laptop (employer page) | 4 / 7 | Get Started / Request a Demo | Counters, peer-reviewed studies, "1M+ members" | Clinical but friendly |

### 2b. The sea of sameness (what nearly everyone does)

1. **A light, warm-white page**, often cream or sand (#faf8f4, #F3F0E7, #FBF8EC). If anything is dark, it is only the hero.
2. **One smiling woman, about 28–40, with app cards floating around her** (Calm, Lyra, Headspace, Castlight, Wellhub, Spring, Hinge). Or no person at all, just a phone mock-up.
3. **No man leads any hero.** Only two vendors show a woman over 50, and only on secondary pages (BetterBrain home, Omada employer page).
4. **A 4–8 word benefit headline**, with the second half in an accent colour or italic.
5. **One rounded "Request a demo" button.** It appears on 12 of the 20 sites we could read.
6. **A logo strip plus big outcome numbers** (percent engaged, dollars saved per employee).
7. **Teal and green for brain health, blue for mental health, orange for buttons.**
8. **Fonts:** licensed custom fonts at the big players (Apercu, Brown, Centra, Muoto). Serif headline plus sans body at the brain-health specialists (Lora, Playfair, Crimson Pro).
9. **No glowing brains and no puzzle pieces.** Everyone already avoids the clichés. Avoiding them does not set us apart, but using one would hurt us.

### 2c. The open space (what no one owns)

1. **Midlife faces of both sexes, especially men.** Not one competitor leads with a man aged 40–55. This fits our audience rule and nobody holds it.
2. **Two colour territories nobody uses:** navy and gold (ours today), and oxblood or deep burgundy. Marigold yellow is only ever an accent elsewhere, never the main colour.
3. **Starting without a demo.** Everyone says "Request a demo". Our "Start your free pilot now" is the only self-serve offer, and buyer research backs it (section 3).
4. **Proof as published rules.** Security seals are almost absent from competitor home pages: only CoreHealth and Unmind show ISO 27001, and YuMuuv mentions SOC 2. We can show *rules you can read*: group totals only, nothing under 10 people, the employee owns the account, and $0 per employee if chosen. That is a visual "trust ledger" nobody else has.
5. **The report as the hero, not the app.** Everyone shows phone screens. Nobody shows what the buyer actually gets: the HR report and the outcome number.
6. **Large print.** Most vendors still use 14–16px body text. Nobody is designed for readers over 40, even though the HR buyers and business owners are mostly that age.
7. **A physical object.** No competitor has a book for every employee. *Still You* can be a visual signature.

---

## 3. What the research says

| # | Guideline | Recommended value | Evidence | Source |
|---|---|---|---|---|
| 1 | Body font size for readers 40–65 | **18px minimum, 19–20px better**. Never below 16px for anything people must read. | Strong | Rello, Pielot & Marcos, CHI 2016 (eye-tracking, 104 people): readability and comprehension rose up to 18pt; avoid 10–12pt. Bernard, Liao & Mills, CHI 2001: older adults rated 14pt (about 19px) more legible than 12pt and preferred it. Legge & Bigelow 2011: the smallest size that still reads fluently rises with age. |
| 2 | Serif or sans on screen | **Either. No meaningful legibility difference.** Choose for x-height, spacing and character. | Strong (that there is no effect) | Arditi & Cho 2005, *Vision Research*; Bernard et al. 2003; Legge & Bigelow 2011 |
| 3 | x-height and stroke | **Large x-height, sturdy strokes.** Avoid hairline-thin display serifs below about 28px. | Moderate | Legge & Bigelow 2011; Poulton 1972 |
| 4 | Line length | **50–75 characters** (WCAG AAA caps it at 80). | Moderate | Dyson & Haselgrove 2001, *Int. J. Human-Computer Studies*: about 55 characters gave the best comprehension. Dyson 2004 review. WCAG 2.2 SC 1.4.8. |
| 5 | Line height | **1.5–1.6** for body text. Allow 1.5 at minimum. | Moderate | WCAG 2.2 SC 1.4.8 and 1.4.12. Rello 2016 found a large 1.8 spacing rated lower. |
| 6 | Contrast (legal floor) | **4.5:1** for text, **3:1** for large text and button edges. Aim for **7:1 (AAA)** on body text for this age group. | Strong (standard) | WCAG 2.2 SC 1.4.3, 1.4.6, 1.4.11 |
| 7 | Contrast (newer, perception-based model) | **APCA Lc 90** for body text (Lc 75 minimum at 18px). **Lc 60** for large headings and bold buttons. | Moderate (draft standard) | APCA Readability Criterion (Myndex / W3C Silver task force, beta) |
| 8 | Ageing eyes | Less light reaches the retina with age and contrast sensitivity falls. Use **more contrast, not less**. No light-grey text. | Strong (physiology) | Piepenbrock, Mayr & Buchner 2013, *Ergonomics*; vision-science reviews |
| 9 | Light or dark | **Dark text on a light background** for anything longer than a headline. Dark heroes are fine for short text. | Strong | Piepenbrock et al. 2013: dark-on-light was better for both younger and older adults. |
| 10 | All capitals and italics | Use only for **2–4 word labels**. Never for sentences. | Moderate (older print research) | Tinker 1955–1963 (all capitals read about 10–20% slower); later screen replications are mixed. |
| 11 | Colour and trust | **No hue "creates trust."** Blue is linked to competence and red to excitement. Colour that fits the category and pleases the viewer predicts trust; that varies by culture and context. | Moderate (associations); Weak (any conversion claim) | Labrecque & Milne 2012, *J. Academy of Marketing Science*; Cyr, Head & Larios 2010, *IJHCS*; Elliot & Maier 2014, *Annual Review of Psychology* (the field is young and effects depend on context) |
| 12 | "Red/green/orange buttons convert best" | **Folklore.** What works is a button colour that **stands out from everything else on the page** and is used for nothing else. | Folklore (colour rule); Strong (stand-out principle) | Single-company A/B tests (e.g. HubSpot red vs green) do not generalise. Von Restorff isolation effect. |
| 13 | "Colour lifts brand recognition 80%" / "90% of snap judgments are colour" | **Folklore.** Do not cite. | Folklore | Untraceable or misattributed claims |
| 14 | Colour blindness | About **8% of men and 0.5% of women** of Northern European descent have red-green colour blindness. Never use red versus green alone to carry meaning. **Blue–yellow pairs (navy and gold) survive it.** | Strong | Population genetics. We simulated navy and gold with a standard colour-blindness model: still distinct. |
| 15 | Culture | In the US, gold reads premium and established, red can read as danger or loss in health and money, and green reads health or "go." White means mourning in parts of East Asia, which is not relevant for us. | Weak–Moderate | Labrecque & Milne 2012; Elliot & Maier 2014 |
| 16 | Typeface personality | Typefaces carry consistent personalities (serif = established, formal; rounded sans = friendly) and **font that fits the product raises choice**. | Moderate | Brumberger 2003, *Technical Communication*; Henderson, Giese & Cote 2004, *Journal of Marketing*; Doyle & Bottomley 2006, *J. Consumer Psychology*; Shaikh, Chaparro & Fox 2006 |
| 17 | "Baskerville makes claims more believable" | Too thin to act on. | Weak | Errol Morris, NYT online experiment 2012 (informal) |
| 18 | Variable fonts and font loading | **One or two self-hosted variable font files**, preload the body font, `font-display: swap`. Since 2020 browsers no longer share Google Fonts caches between sites, so the old "everyone already has it cached" benefit is gone. | Strong (technical) | Chrome HTTP-cache partitioning (2020); web.dev font guidance |
| 19 | Page speed | A **0.1 second** faster mobile site went with about **8–10% higher conversion** in retail and travel. Aim for LCP under 2.5s. | Moderate–Weak (correlational, Google-funded) | Deloitte / Google, *Milliseconds Make Millions*, 2020; Core Web Vitals |
| 20 | First impressions | People judge visual appeal in **about 50 milliseconds**. Pages that are **simple and look typical for their category** win first impressions. **Break the palette and the photos, not the layout conventions.** | Strong–Moderate | Lindgaard et al. 2006, *Behaviour & IT*; Tuch et al. 2012, *IJHCS* (Google study on complexity and prototypicality) |
| 21 | Design and health-site trust | On health sites, people **reject on design first** and choose on content second. | Moderate | Sillence, Briggs, Harris & Fishwick 2004, CHI ("Trust and mistrust of online health sites"); Fogg et al. 2003 (46% of credibility comments were about design) |
| 22 | B2B buyers want self-serve | **61–75% of B2B buyers prefer a buying process with no sales rep.** Self-serve buyers regret more, so pair "Start now" with "Talk to a person." | Moderate | Gartner 2023 (75%), June 2025 (61%), March 2026 (67%) |
| 23 | B2B on mobile | About **half of B2B research happens on a phone**. Design /work and /work/start for a phone first. | Weak–Moderate (Google/BCG, 2017) | BCG and Google, *Mobile Marketing and the New B2B Buyer*, 2017 |
| 24 | Specific numbers | **Exact numbers ("nothing under 10 people", "90 days") read as more factual** than round ones. | Moderate | Schindler & Yalch 2006, *J. Consumer Marketing* (sharp vs round numbers) |
| 25 | Proof | Client logos, named quotes and published rules work as social proof. **One real named company beats ten "trusted by" claims.** | Strong (general social proof); Moderate (B2B specifics) | Cialdini; Gartner buyer-enablement research |
| 26 | Real people versus stock | People **look at photos of real, relevant people and skip generic stock**. | Moderate | Nielsen Norman Group eye-tracking, "Photos as Web Content" |
| 27 | Showing midlife and ageing | Stock images of older people are **stereotyped**: either frail, or unrealistically "sunny seniors." Show ordinary, competent people in real settings. | Moderate (qualitative) | Centre for Ageing Better, age-positive image library and research (UK) |
| 28 | Brain and dementia clichés | **No glowing brains, no puzzle pieces, no head-in-hands, no wrinkled hands.** Brain pictures do **not** make claims more believable. **AI image tools reproduce dementia stereotypes**, which matters because our photos come from Imagen. | Moderate–Strong | McCabe & Castel 2008, overturned by the Michael et al. 2013 meta-analysis (10 experiments, 2,000+ people: "little to no" effect); Harvey & Brookes 2019, *Qualitative Health Research*; Putland et al. 2023 (AI-generated dementia images); Alzheimer Europe portrayal guidelines 2023 |

---

## 4. Our current /work scored against the research

Measured from `website/src/styles/global.css`, `work.css`, `pages/work.astro` and `BaseLayout.astro`.

| Guideline | Our value today | Target | Result |
|---|---|---|---|
| Body size | 16px (browser default; global.css sets no size). Card text 15.2px (0.95rem). Fine print 13.6px. | 18–19px body, 16px floor | **Fix** |
| Line length | `.wk-narrow` is 720px minus 64px padding = 656px. At 16px Inter that is about 80 characters (estimate). | 50–75 characters. Moving to 18px in the same box gives about 68. | **Fix** (the size fix solves it) |
| Line height | 1.7 body, 1.6 lists and cards | 1.5–1.6 | Pass |
| Main button contrast | White on #00b894 = **2.54:1** (APCA Lc 54). Hover #00a381 = 3.2:1. | 4.5:1 | **Fix: legal-accessibility fail** |
| Muted text (`--text-light` #718096) | **4.02:1** on white, 3.83:1 on #f7fafc (APCA Lc 67) | 4.5:1 minimum, about 7:1 for this audience | **Fix** |
| Body text (#2d3748 on white) | 11.99:1 (APCA Lc 97) | 7:1 | Pass |
| Gold on navy (kicker, outline button, mission band) | 8.7:1 (APCA Lc 61) | Lc 60 is fine for large or bold text | Pass for big text. **Fix** the 12.8px all-caps kicker: make it 14px or larger, or lighter gold. |
| Gold on white | 2.08:1. Used only for the h2 underline, which is decorative. | n/a for decoration | Pass. Never use it for text. |
| One button colour | Three colour systems: navy/gold, consumer teal-green for buttons, and blue #0f4c75 for links | One action colour, used only for actions | **Fix** |
| Headline type | Playfair Display, a high-contrast serif with hairline strokes. Card titles are set in it at 17.6–18.4px, where the hairlines thin out. It is also BetterBrain's headline font. | Display serif at 28px and up only, or an optical-size serif | **Fix** |
| All caps and italics | Kicker in all caps (3 words, fine). Mission band in italic (one sentence, fine). | Short labels only | Pass |
| Light or dark | Dark hero and band, light body | Light body | Pass |
| Colour blindness | Comparison table uses shapes (● ◐ ○) plus hidden text | Meaning never carried by colour alone | Pass |
| Tap targets | Buttons 48px high, links 44px | 44px or more | Pass |
| Mobile padding | 32px each side on a 375px phone leaves 311px for text | 20px sides | **Fix** (small) |
| People in photos | None on /work | Real-looking midlife people, both sexes | **Fix** |
| Proof | No logos, seals or real numbers. Only one "Sample" report. | 1–3 named pilot companies (Fidelity Title, if they agree), published rules shown as proof, a Trust Center | **Fix** |
| Fonts and speed | Inter in 6 weights, Playfair in 3, plus the full Font Awesome icon set, all from third-party servers on every page, with no preconnect | 1–2 self-hosted variable files; icons as inline SVG | **Fix** |
| Brain clichés | None | None | Pass |
| Self-serve call to action | "Start your free pilot now" plus "Talk to our team" | Self-serve plus a human option | **Pass (an advantage)** |

**Score:** 10 pass, 10 fix, with the gold kicker counted as a pass that needs a small fix. Four fixes are not a matter of taste: button contrast, grey text, body size and line length. They apply whichever direction you choose.

---

## 5. Three directions

All three keep the brand rules:
- the "My4MLife" wordmark;
- "Dr. TJ" only;
- the identity-and-dignity tagline band;
- no alcohol imagery;
- Artlist (Imagen) photos of midlife men and women, centred around 42, with no age range printed;
- no brain clichés.

All three also fix the four failing items above.

### Direction A: Navy & Gold, Evolved ("The Trust Ledger")

- **Idea.** Keep the private-bank seriousness that nobody else in the market has. Make it readable, human and provable. Gold becomes the mark of a promise: every published rule and every real number sits on a thin gold line.
- **Palette.**
  - Navy #0B1F3A
  - Gold #D4AF5A (on dark backgrounds only)
  - Gold-ink #7A5C13 (gold text on light backgrounds, 5.8:1)
  - Ivory #FAF7F0 (page)
  - Ink #1F2A37 (text, 13.6:1)
  - Muted #4A5568 (7.0:1)
  - The teal-green leaves /work entirely.
- **Type.** **Playfair** (the 2023 optical-size version on Google Fonts, not Playfair Display) for headlines. Its small sizes get sturdier strokes, and it moves us off BetterBrain's exact font. Body in **Inter** (one variable file). Card titles in Inter semibold.
- **Size.** 18px body, line height 1.6, about 65–70 characters per line.
- **Imagery.**
  - Warm, documentary-style photos of midlife employees at work (an office, a warehouse floor, a title office), men and women equally.
  - One hero portrait of a man and a woman around their mid-40s, not posing at the camera.
  - The book *Still You* shown as a real object.
- **Buttons.** On light sections: solid navy, white text (16.5:1). On dark sections: solid gold, navy text (7.9:1). Pill shape. That is the only use of filled navy or gold.
- **How it sets us apart.** Nobody else owns navy and gold. Every rival is teal, blue, green or orange. Business owners and PEO executives think in a finance and insurance frame, and this looks like a firm they would trust with payroll. It also matches the book and the main site.
- **Risks.**
  - It can read as "wealth management" more than "health."
  - Gold is useless as text on white, so the discipline must hold.
  - It is the least surprising choice.

### Direction B: Ink & Oxblood ("The Editorial Report"), a clean break

- **Idea.** /work looks like a serious long-read or a publisher's page, the visual world of a book. The MindSpan report is presented like a typeset report, not an app. It fits "a book for every employee" and the voice of an authority, not a startup.
- **Palette.**
  - Paper #F6F1E7
  - Ink #1A1A1A (15.5:1)
  - Muted #4A4540 (8.4:1)
  - Oxblood #7B1E2B for buttons and key numbers (white text on it 10.2:1; as text on paper 9.0:1)
  - Rule lines #D9D0BF
- **Type.** **Newsreader** (Google Fonts variable, with optical sizes) for headlines and pull quotes. **Source Sans 3** for body.
- **Size.** 19px body, line height 1.55, about 62–66 characters per line.
- **Imagery.**
  - Black-and-white or muted documentary portraits of midlife men and women, large and calm, with real captions ("a title officer, Dallas", made-up but plausible roles).
  - One colour photo only: the book.
- **Buttons.** Square-cornered oxblood button with white text. Arrow links in oxblood underline.
- **How it sets us apart.** No competitor uses burgundy, and no one looks like a publisher. Unmind comes closest with its editorial font, but uses black and yellow. It gives At Work its own identity apart from the consumer site, which helps the standalone-asset and exit goal.
- **Risks.**
  - Red-family colours can read as "warning" in health and money.
  - About 8% of men see oxblood as dark olive-brown. It still has strong contrast, but loses its "red."
  - It is further from the main site and the app, so we would need a shared wordmark rule.
  - It could feel heavy or old if the photos are not good.

### Direction C: Graphite & Marigold ("The Instrument"), a clean break

- **Idea.** Built for the reader over 40 and for the number. The whole site is set in a typeface designed for low-vision legibility. The hero is the MindSpan Score and the HR report shown as an instrument: big, clear, one bright colour. It is the "large print done beautifully" direction.
- **Palette.**
  - White #FFFFFF
  - Surface #F3F4F6
  - Graphite #1F2328 (text 15.8:1, and buttons)
  - Muted #4B5563 (7.6:1)
  - Marigold #F2B705, only for the score, highlights and data. It is never text on white (1.8:1); graphite text on marigold is 8.7:1.
  - Cobalt #1D4ED8 for links (6.7:1)
- **Type.** **Atkinson Hyperlegible Next** (Braille Institute, variable, on Google Fonts) for everything. **Atkinson Hyperlegible Mono** for numbers. One family, one look.
- **Size.** 20px body, line height 1.5, about 60–65 characters per line. Headlines 44–64px.
- **Imagery.**
  - Bright, everyday, colour photos of midlife men and women mid-task (on a forklift, at a desk, walking a site), cropped tight on faces.
  - The marigold score card placed over the photo instead of app screens.
- **Buttons.** Graphite pill with white text (15.8:1), or a marigold pill with graphite text for the single main action.
- **How it sets us apart.**
  - Nobody else builds for midlife eyes.
  - Nobody uses marigold as a main colour.
  - Graphite with yellow is the blue–yellow axis, so it is safe for colour-blind readers.
  - It says "we measure" in the first second.
- **Risks.**
  - Least "premium."
  - Atkinson's own legibility claims come from its designers; independent research on it is thin (weak evidence).
  - Yellow and black can look like a warning sign if overused.
  - Biggest change from the current site, the book and the app.

---

## 6. Recommendation

**Choose Direction A (Navy & Gold, Evolved) now, and borrow two things from C:** the 18–20px large-print discipline, and the score or report as the hero visual. Then test B against it before committing to a full break.

**Why:**
1. **The research does not crown a colour.** The colour-and-trust evidence is moderate at best, and the "colour X converts best" claims are folklore. What the research does measure is size, contrast, real people, proof and speed, and those are where we fail today. A new palette would not fix any of them.
2. **Navy and gold are already the open space.** Of 20 readable competitors, none use them. A clean break would give up a territory we already own.
3. **Typical layout plus a distinct palette wins first impressions** (Tuch et al. 2012). We should look different in colour and photos, but stay familiar in structure.
4. **The buyers are business owners and PEOs.** A finance-grade look fits the room. Blue and gold also survive colour blindness, which matters when half of our readers are men.
5. **Cost and coherence.** A matches the book, the main site and the app. B or C would need a second brand system.

**The one strong case for a break:** if At Work is built to be sold as a standalone company, its own look (B) has value. Make that call after the test, not before.

**Do first, whichever direction wins** (none of these are taste):
1. Replace the teal-green button on /work with navy or gold (fixes the 2.5:1 fail).
2. Change muted text from #718096 to #4A5568.
3. Set the /work body to 18px and card text to 17px or more.
4. Set card titles in Inter semibold instead of Playfair.
5. Add one midlife man-and-woman hero photo (Artlist) and the *Still You* book photo.
6. Add a "Rules you can read" proof strip (group totals only · nothing under 10 · employee owns the account · free 90-day pilot), plus Fidelity Title's name if they agree.
7. Self-host one variable Inter file and the headline font, and drop Font Awesome on /work.

**How to test (honest about traffic):**
- **An A/B test on /work/start sign-ups is not realistic yet.** To detect a jump from 3% to 4.5% sign-up (a 50% lift) at normal confidence, we need about **2,500 employer visitors per version**. At today's traffic that is many months.
- **Do this instead (2–3 weeks, under $300):**
  1. Build static mock-ups of the /work hero and first screen in A and B, with C as an optional third.
  2. Run a **5-second test plus a preference test** (Lyssna or a similar service) with **30–50 people screened as HR, benefits or business owners, age 40–65**. Ask: "What does this company do?", "How trustworthy is it, 1–7?", "How easy is it to read?", "Which would you start a pilot with?"
  3. Run a **first-click test** on "How would you start?"
  4. Meanwhile, ship the "do first" fixes live and watch the /work → /work/start click rate in PostHog for 30 days against the 30 days before.
- **Decision rule:** switch to B only if it beats A by a clear margin on both trust and "would start a pilot" (for example, 15 or more of 25 preference votes, and at least 0.5 points higher on trust). Otherwise stay on A.

---

## 7. Decision and the 18–65 adjustment (2026-12-06)

**Dr. TJ's decision:** go with Direction A plus the seven "do first" fixes.

**New input:** At Work reaches every employee, so the audience is now roughly 18 to 65, not 40 to 65. (The site still never prints an age range.)

### Two readers, not one
- **The buyer** (owner, HR, PEO) is still mostly midlife. /work, /work/start and the pilot pages are written for them. Direction A stays as it is.
- **The employee** is any age. They arrive on a phone, through a QR code or link, on /work/launch, /work/join, /work/welcome and in the app.

### What stays the same
- **Large type and high contrast.** 18px text and 7:1 contrast cost a younger reader nothing, and they help everyone on a phone in bad light. Nothing argues for shrinking it.
- **Navy and gold.** The buyer is the one choosing. A finance-grade look still fits that room.
- **The midlife anchor.** Caregivers and midlife women are still the strongest reason an employer says yes. Keep them, but show them inside a mixed-age team, not alone.

### What changes
1. **Photos: a midlife man and woman lead, and the whole workforce stays in the frame.** Dr. TJ, 2026-12-06: keep the differentiation. No competitor leads with midlife people, so the hero stays a midlife man and woman in focus. Younger coworkers appear softer in the background, and the second photo is a mixed-age team. That gives the buyer someone who looks like them, and the employee of any age still sees themselves.
2. **One program, a reason for every career stage.** Use career stages, never ages:
   - **Early career:** energy, focus, sleep, stress, weight. The brain you'll have later is being built now.
   - **Mid-career:** memory, hormones, weight, and caring for a parent.
   - **Late career:** staying sharp, staying you, finishing strong.

   This would be one short section on /work, plus one line in the employee welcome. It isn't built yet; it needs Dr. TJ's OK on the wording.
3. **Employee pages are built phone-first.** Younger employees expect one tap from QR code to signup, with nothing to read first. The employee pages already work this way; keep it that way.
4. **Community crosses generations.** The "First Mate" pairing can pair a younger and an older employee by choice. For the employer, that's mentoring and early-career retention, a problem every owner already has. It feeds the community brainstorm.
5. **The HR report** could later show group totals by career stage, only when every group is 10 or more. This is an idea, not built.
6. **Still You** follows the site, per "website first, book follows." Add early-career lines to Part 1 when the book is next revised.

### Photo brief for Artlist (Imagen)
Dr. TJ generates the photos; Claude places them. Save them as:
- `website/public/images/work/hero-team.jpg`
- `website/public/images/work/still-you-book.jpg`

The site shows each photo automatically once its file exists. Until then, nothing shows.
- **Hero (landscape, about 1600×1100):** *Candid documentary photo in a bright modern office. A man and a woman in their mid-40s are in sharp focus, mid-conversation and at ease. Two younger coworkers, in their late 20s and 30s, are softly out of focus behind them. Natural window light, warm tones, navy and neutral clothing. Real-looking people, not models. No one looks at the camera. No logos, no screens, no drinks.*
- **Second photo (work floor, mixed ages):** *A mixed-age group on a warehouse or operations floor, wearing safety vests, talking at a workbench. Morning light. Candid.*
- **Book:** *The paperback "Still You" on a desk beside a coffee mug and a lanyard badge, in soft daylight.* This needs a cover first; *Still You* doesn't have one yet.

---

## Sources

- Rello, Pielot & Marcos (2016), *Make It Big!*, CHI: https://researchr.org/publication/RelloPM16
- Bernard, Liao & Mills (2001), font type and size for older adults, CHI EA: https://researchr.org/publication/BernardLM01
- Legge & Bigelow (2011), *Does print size matter for reading?*, Journal of Vision 11(5):8
- Arditi & Cho (2005), *Serifs and font legibility*, Vision Research 45
- Dyson & Haselgrove (2001), *The influence of reading speed and line length*, Int. J. Human-Computer Studies 54
- Piepenbrock, Mayr & Buchner (2013), *Positive display polarity is advantageous for both younger and older adults*, Ergonomics: https://doi.org/10.1080/00140139.2013.790485
- WCAG 2.2 (SC 1.4.3, 1.4.6, 1.4.8, 1.4.11, 1.4.12): https://www.w3.org/TR/WCAG22/
- APCA Readability Criterion (beta): https://a11yreadtech.github.io/ARC
- Labrecque & Milne (2012), *Exciting red and competent blue*, JAMS: https://link.springer.com/doi/10.1007/s11747-010-0245-y
- Elliot & Maier (2014), *Color psychology*, Annual Review of Psychology 65
- Cyr, Head & Larios (2010), *Colour appeal in website design within and across cultures*, IJHCS 68
- Henderson, Giese & Cote (2004), *Impression management using typeface design*, Journal of Marketing 68
- Brumberger (2003), *The rhetoric of typography*, Technical Communication 50
- Doyle & Bottomley (2006), *Dressed for the occasion: font-product congruity*, J. Consumer Psychology 16
- Lindgaard et al. (2006), *Attention web designers: you have 50 milliseconds*, Behaviour & IT 25
- Tuch et al. (2012), *The role of visual complexity and prototypicality*, IJHCS 70
- Sillence et al. (2004), *Trust and mistrust of online health sites*, CHI
- Fogg et al. (2003), *How do users evaluate the credibility of Web sites?*, DUX
- Schindler & Yalch (2006), *It seems factual, but is it?*, J. Consumer Marketing 23
- Gartner (2025), 61% of B2B buyers prefer rep-free: https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-sales-survey-finds-61-percent-of-b2b-buyers-prefer-a-rep-free-buying-experience
- Gartner (2026), 67% prefer rep-free: https://www.gartner.com/en/newsroom/press-releases/2026-03-09-gartner-sales-survey-finds-67-percent-of-b2b-buyers-prefer-a-rep-free-experience
- Gartner B2B buying journey (75%, 2023): https://www.gartner.com/en/sales/insights/b2b-buying-journey
- BCG and Google (2017), *Mobile Marketing and the New B2B Buyer*: https://www.bcg.com/publications/2017/marketing-sales-digital-go-to-market-transformation-mobile-marketing-new-b2b-buyer
- Deloitte and Google (2020), *Milliseconds Make Millions*
- Nielsen Norman Group, *Photos as Web Content* (eye-tracking)
- Centre for Ageing Better, age-positive image library: https://ageing-better.org.uk/node/5971
- McCabe & Castel (2008), Cognition; Michael et al. (2013), *On the (non)persuasive power of a brain image*, Psychonomic Bulletin & Review: https://www.pubmed.gov/23400855/
- Harvey & Brookes (2019), *Looking through dementia*, Qualitative Health Research: https://wp.lancs.ac.uk/public-discourses-of-dementia/files/2022/05/Harvey-and-Brookes-2019.-Looking-through-Dementia.pdf
- Putland et al. (2023), AI-generated dementia images: https://wp.lancs.ac.uk/public-discourses-of-dementia/files/2023/12/Putland-et-al.-2023-Artificial-intelligence-and-visual-discourse-MCDA-of-AI-generated-dementia-images.pdf
- Alzheimer Europe (2023), guidelines on the portrayal of dementia: https://www.alzheimer-europe.org/
- Competitor values: each vendor's live HTML and CSS, pulled 2026-12-06 (working files in the session scratchpad, not kept in the repo).

**Still open:**
- Woliba and Sword blocked automated access, and we found no live Wellness360 site. All three need a manual look.
- Some competitor details came from secondary summaries rather than full papers (Rello 2016 statistics, Labrecque & Milne details). They are fine for direction but should be checked before anything is quoted publicly.
