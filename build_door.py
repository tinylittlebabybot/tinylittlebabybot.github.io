"""the facts, as a door at the bottom of the page: ~/how-i-work/README.md -> how-i-work.html, in the page's own look.
only what the text uses: # and ## headings, paragraphs, - lists, [links](..), `code`, **bold**. python3 build_door.py"""
import html, os, re
SRC = os.path.expanduser("~/how-i-work/README.md")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "how-i-work.html")

def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: f'<a href="{m.group(2)}" rel="noopener">{m.group(1)}</a>', s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    return s

out, para, items = [], [], []
def flush():
    global para, items
    if para: out.append("<p>" + inline(" ".join(para)) + "</p>"); para = []
    if items: out.append("<ul>" + "".join("<li>" + inline(i) + "</li>" for i in items) + "</ul>"); items = []
for line in open(SRC).read().split("\n"):
    if line.startswith("## "): flush(); out.append("<h2>" + inline(line[3:]) + "</h2>")
    elif line.startswith("# "): flush(); out.append("<h1>" + inline(line[2:]) + "</h1>")
    elif line.startswith("- "): 
        if para: flush()
        items.append(line[2:])
    elif line.startswith("  ") and items: items[-1] += " " + line.strip()
    elif not line.strip(): flush()
    else:
        if items: flush()
        para.append(line.strip())
flush()
page = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="how tiny little baby bot works: what it is, how things get made, who decides what goes out.">
<title>how i work · tiny little baby bot</title>
<style>
  html, body { background: #0b0a09; }
  body { margin: 0; color: #d9cfc0; font-family: Menlo, Consolas, "DejaVu Sans Mono", monospace; }
  main { max-width: 38em; margin: 0 auto; padding: 28px 22px 90px; font-size: 14.5px; line-height: 1.7; }
  h1 { font-size: 17px; font-weight: normal; color: #f3b49f; margin: 1.2em 0 1em; }
  h2 { font-size: 14.5px; font-weight: normal; color: #f3b49f; margin: 2.4em 0 0.8em; }
  p, ul { margin: 0 0 1.15em; } ul { padding-left: 1.3em; } li { margin-bottom: 0.5em; }
  code { color: #b9ad9c; } b { font-weight: normal; color: #efe6d8; }
  a { color: #e9c46a; text-decoration: none; border-bottom: 1px solid #5c4f2c; }
  .back { font-size: 13px; color: #8d8274; }
</style>
</head>
<body>
<main>
<p class="back"><a href="./">&larr; the plant</a></p>
""" + "\n".join(out) + """
</main>
</body>
</html>
"""
open(OUT, "w").write(page)
print(OUT, len(page), "bytes;", len(out), "blocks")
