"""Build a single-file HTML reading copy of the Still You draft.
Usage: python3 build_reader.py <_MASTER.md> <_NOTES-for-TJ.md> <_EDIT-LOG.md|-> <out.html>
"""
import html, re, sys, markdown

master_p, notes_p, log_p, out_p = sys.argv[1:5]
strip_comments = lambda s: re.sub(r"<!--.*?-->", "", s, flags=re.S)

def md(text):
    out = markdown.markdown(strip_comments(text), extensions=["tables", "sane_lists"])
    # highlight review markers
    out = re.sub(r"\[(VERIFY[^\]]*|SOURCE NEEDED[^\]]*)\]", r'<mark>[\1]</mark>', out)
    return out

master = open(master_p).read()
notes = open(notes_p).read()
log = open(log_p).read() if log_p != "-" else ""

body = md(master)
# give chapter / part headings ids for the contents rail
toc = []
def add_id(m):
    level, text = m.group(1), m.group(2)
    plain = re.sub(r"<[^>]+>", "", text)
    slug = re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")[:60] or "s"
    if level == "1":
        toc.append((slug, plain))
    return f'<h{level} id="{slug}">{text}</h{level}>'
body = re.sub(r"<h([12])>(.*?)</h\1>", add_id, body)
words = len(re.findall(r"\b\w+\b", re.sub(r"<[^>]+>", " ", body)))
markers = len(re.findall(r"<mark>", body))
toc_html = "".join(f'<a href="#{s}">{html.escape(t)}</a>' for s, t in toc)

notes_html = md(notes)
log_html = md(log) if log else ""

page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Still You draft</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>
/* VOICE: a quiet galley proof an author reads in bed on a phone; calm, warm, no decoration.
   IDEA: the book itself: a cover, then pages; review marks like a highlighter on a proof.
   PICTURE: the cover, drawn in CSS, carrying title, subtitle and cover line.
   COLOUR and TYPE: white page, deep ink, one deep-blue accent, highlighter yellow for marks; Literata body, Inter for labels.
   LAYOUT: cover band, a two-tab switch (Book / Your decisions), contents rail on wide screens, 66ch column. */
:root{{color-scheme:light dark;--bg:light-dark(#ffffff,#121417);--ink:light-dark(#1b1c20,#e7e6e2);--soft:light-dark(#5c5f66,#a3a6ad);--line:light-dark(#e4e4e8,#2a2d33);--acc:light-dark(#1f4e8c,#8fb3ea);--cover:light-dark(#14305a,#0d1f3b);--mark:light-dark(#fff1a6,#5a4d00)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 Literata,Georgia,serif;overflow-x:clip}}
.band{{padding:clamp(28px,4vw,64px) max(5vw,16px)}}
.cover{{background:var(--cover);color:#f3f1ea;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center}}
.book{{aspect-ratio:2/3;max-height:420px;margin-inline:auto;width:min(100%,280px);background:linear-gradient(160deg,#1f4e8c,#0e2547);border-radius:4px 10px 10px 4px;box-shadow:inset 10px 0 0 rgba(0,0,0,.25),0 24px 40px rgba(0,0,0,.35);padding:28px 22px;display:flex;flex-direction:column;justify-content:space-between}}
.book h1{{font-size:44px;line-height:1.05;margin:0;letter-spacing:-.01em}}
.book p{{margin:0;font:13px/1.45 Inter,system-ui,sans-serif;opacity:.9}}
.book .by{{font-weight:600;opacity:1}}
.meta h2{{font-size:clamp(28px,4vw,40px);line-height:1.1;margin:0 0 12px;text-wrap:balance}}
.meta p{{font:16px/1.6 Inter,system-ui,sans-serif;margin:0 0 10px;color:#d7dbe4}}
.tabs{{display:flex;gap:8px;flex-wrap:wrap;padding:14px max(5vw,16px);border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:2}}
.tabs button{{font:600 15px Inter,system-ui,sans-serif;padding:10px 16px;min-height:44px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}}
.tabs button[aria-selected=true]{{background:var(--acc);border-color:var(--acc);color:var(--bg)}}
.tabs button:focus-visible{{outline:3px solid var(--acc);outline-offset:2px}}
.wrap{{display:grid;grid-template-columns:220px minmax(0,1fr);gap:40px;max-width:1240px;margin:0 auto;padding:24px max(5vw,16px) 80px}}
nav.rail{{position:sticky;top:84px;align-self:start;max-height:calc(100vh - 100px);overflow:auto;font:14px/1.4 Inter,system-ui,sans-serif}}
nav.rail a{{display:block;padding:6px 0;color:var(--soft);text-decoration:none}}nav.rail a:hover{{color:var(--acc)}}
article{{max-width:66ch}}
article h1{{font-size:32px;line-height:1.15;margin:2.4em 0 .6em;text-wrap:balance;padding-top:1.2em;border-top:1px solid var(--line)}}
article h2{{font-size:21px;line-height:1.3;margin:1.8em 0 .5em}}
article blockquote{{margin:1.4em 0;padding:14px 18px;border-left:3px solid var(--acc);background:light-dark(#f4f7fc,#1a2230);font-size:16px}}
article blockquote p{{margin:.3em 0}}
table{{border-collapse:collapse;width:100%;font:15px/1.4 Inter,system-ui,sans-serif;margin:1em 0}}td,th{{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}}
.scroll{{overflow-x:auto}}
mark{{background:var(--mark);color:inherit;padding:0 3px;border-radius:3px;font:600 13px Inter,system-ui,sans-serif}}
.note{{font:14px/1.5 Inter,system-ui,sans-serif;color:var(--soft)}}
[hidden]{{display:none!important}}
@media(max-width:900px){{.wrap{{grid-template-columns:minmax(0,1fr)}}nav.rail{{position:static;max-height:none;display:flex;flex-wrap:wrap;gap:4px 14px}}nav.rail a{{padding:4px 0}}}}
@media(max-width:600px){{.cover{{grid-template-columns:minmax(0,1fr)}}body{{font-size:17px}}article h1{{font-size:27px}}}}
</style></head><body>
<header class="band cover">
  <div class="book"><div><h1>Still You</h1><p style="margin-top:12px">Stay sharp, strong, and yourself for every year ahead.</p></div>
  <p>Don't lose your identity and your dignity while you still have a choice.</p><p class="by">Dr. TJ · My4MLife</p></div>
  <div class="meta"><h2>First full draft, ready for your read</h2>
  <p>Fifteen chapters plus front and back pages, about {words:,} words. Drafted overnight from your three books, with credited quotes from Randall's.</p>
  <p>Yellow marks are things to check before print ({markers} in all). "Your decisions" lists every judgment call waiting for a yes or no.</p>
  <p class="note" style="color:#b9c2d3">Private draft for Dr. TJ. Not for sharing yet.</p></div>
</header>
<div class="tabs" role="tablist">
  <button role="tab" id="t-book" aria-selected="true" aria-controls="p-book">The book</button>
  <button role="tab" id="t-dec" aria-selected="false" aria-controls="p-dec">Your decisions</button>
</div>
<div id="p-book" role="tabpanel" class="wrap"><nav class="rail" aria-label="Contents">{toc_html}</nav><article>{body}</article></div>
<div id="p-dec" role="tabpanel" class="wrap" hidden><nav class="rail" aria-label="Sections"><a href="#notes-top">Drafting notes</a>{'<a href="#log-top">Editor log</a>' if log_html else ''}</nav>
<article><h1 id="notes-top" style="border:0;margin-top:0">Drafting notes</h1>{notes_html}{'<h1 id="log-top">Editor log</h1>' + log_html if log_html else ''}</article></div>
<script>{{
const tabs=[["t-book","p-book"],["t-dec","p-dec"]];
const show=id=>{{for(const [t,p] of tabs){{const on=t===id;document.getElementById(t).setAttribute("aria-selected",on);document.getElementById(p).hidden=!on}}scrollTo({{top:document.querySelector(".tabs").offsetTop}})}};
for(const [t] of tabs)document.getElementById(t).addEventListener("click",()=>show(t));
for(const t of document.querySelectorAll("article table")){{const w=document.createElement("div");w.className="scroll";t.replaceWith(w);w.append(t)}}
}}</script>
</body></html>"""
open(out_p, "w").write(page)
print(f"wrote {out_p}: {words} words, {markers} markers, {len(toc)} top headings")
