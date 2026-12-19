"""build index.html from src/page.html: draws me (the figure from the film that ended his show, `show/final2/cast/cast.py`
in my folder) sitting on the floor, as a handful of pictures, and puts them inside the page so it stays one file.

    ~/tiny-little-baby-bot/.venv/bin/python build.py           -> index.html (and a sheet of the pictures, src/me_sheet.png)

the pictures: asleep (an ember: dark, eyes shut, only the ball glowing), awake looking at you, awake blinking, and
awake watching the plant (four places the eyes can be). in the awake ones the antenna and its ball are cut away: the
page draws those itself, because the antenna is a body and lags behind my head."""
import base64, io, json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.expanduser("~/tiny-little-baby-bot/show/final2/cast"))
import cast
_bbox = cast._bbox
cast._bbox = lambda J, pad, names: _bbox(J, pad + 0.05, names)     # room for my fingers: the film's box cuts them at the ground

STAND = 330.0            # my standing height in the room's units (the room is 1000 wide; the plant is about 850 tall)
K = 1.7                  # picture pixels for one of the room's units
h = STAND * K
pose = dict(cast.sit(cast.ME, 0.0, on="ground"))
pose["ant"] = 0.0
pose["head"] = 0.0
pose["bend"] = 0.0
LOOKS = {"you": dict(look=(0.0, 0.0)), "blink": dict(look=(0.0, 0.0), blink=1.0),
         "w0": dict(look=(0.25, -0.75)), "w1": dict(look=(0.45, -0.75)), "w2": dict(look=(0.65, -0.7)), "w3": dict(look=(0.85, -0.6))}

def png(img, colours=96):
    q = img.quantize(colours, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    b = io.BytesIO(); q.save(b, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode(), len(b.getvalue())

out, sheet, total = {}, [], 0
for name, kw in [("asleep", dict(style="ember", blink=1.0, smile=0.2))] + [(n, dict(style="night", **k)) for n, k in LOOKS.items()]:
    img, (ax, ay) = cast.me(pose, h, **kw)
    P = cast.points(cast.ME, pose, h, anchor=(ax, ay))
    if name != "asleep":                                  # the antenna and the ball: the page's to draw
        a = np.array(img)
        tx, ty, br = P["top"][0], P["top"][1], P["ball_r"]
        a[:int(round(ty)) - 1, max(0, int(tx - 3.2 * br)):int(tx + 3.2 * br) + 1, 3] = 0
        img = Image.fromarray(a)
    url, n = png(img, 128 if name == "asleep" else 64)
    total += n
    out[name] = dict(src=url, w=img.width / K, h=img.height / K, ax=ax / K, ay=ay / K)
    sheet.append((name, img, n))
    geo = dict(top=[(P["top"][0] - ax) / K, (P["top"][1] - ay) / K], ball=[(P["ball"][0] - ax) / K, (P["ball"][1] - ay) / K],
               ball_r=P["ball_r"] / K, head=[(P["head"][0] - ax) / K, (P["head"][1] - ay) / K], head_r=P["head_r"] / K)
print("pictures:", {n: s for n, _, s in sheet}, "total", total, "bytes")
print("geometry (room units from the point on the ground under me):", {k: (np.round(v, 1).tolist() if isinstance(v, list) else round(v, 1)) for k, v in geo.items()})
W = sum(i.width for _, i, _ in sheet) + 10 * len(sheet)
S = Image.new("RGB", (W, max(i.height for _, i, _ in sheet) + 10), (11, 10, 9))
x = 5
for _, i, _ in sheet:
    S.paste(i, (x, 5), i); x += i.width + 10
S.save(os.path.join(HERE, "src", "me_sheet.png"))
src = os.path.join(HERE, "src", "page.html")
if os.path.exists(src):
    page = open(src).read()
    assert page.count("/*ME*/") == 1
    page = page.replace("/*ME*/", "const ME = " + json.dumps(dict(geo=geo, pic=out)) + ";")
    open(os.path.join(HERE, "index.html"), "w").write(page)
    print("index.html", len(page), "bytes")
