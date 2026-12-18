"""Contact sheets of the generated MOD GUI screenshots (a review aid; writes to the given directory)."""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
MODGUI = os.path.join(HERE, "..", "..", "src", "ToobAmp.lv2", "modgui")
out_dir = sys.argv[1] if len(sys.argv) > 1 else "/tmp/sheets"
os.makedirs(out_dir, exist_ok=True)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
files = [f for f in sorted(glob.glob(os.path.join(MODGUI, "screenshot-toob-*.png")))]
imgs = [(os.path.basename(f)[len("screenshot-"):-4], Image.open(f).convert("RGBA")) for f in files]
imgs = [x for x in imgs if x[0] != "toob-power-stage"]      # the old rack GUI, not generated


def sheet(group, name, cols=2, scale=0.8, gap=24):
    ims = [(n, im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)) for n, im in group]
    rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    colw = [max([r[c][1].width for r in rows if len(r) > c] or [0]) for c in range(cols)]
    H = sum(max(im.height for n, im in r) + 22 + gap for r in rows) + gap
    W = sum(colw) + gap * (cols + 1)
    out = Image.new("RGBA", (W, H), (51, 51, 51, 255)); d = ImageDraw.Draw(out); y = gap
    for r in rows:
        x = gap
        for c, (n, im) in enumerate(r):
            d.text((x, y), n, fill=(220, 220, 220, 255), font=font); out.alpha_composite(im, (x, y + 20)); x += colw[c] + gap
        y += max(im.height for n, im in r) + 22 + gap
    path = os.path.join(out_dir, name)
    out.convert("RGB").save(path); print(path)


windows = ["toob-parametric-eq", "toob-parametric-eq-stereo", "toob-three-band-eq", "toob-three-band-eq-stereo", "toob-tone",
           "toob-tone-stereo", "toob-cab-sim", "toob-input-stage", "toob-tremolo", "toob-tremolo-mono", "toob-tuner"]
sel = [x for x in imgs if x[0] in windows]
rest = [x for x in imgs if x[0] not in windows]
sheet(sel[:4], "A-windows-1.png", cols=1)
sheet(sel[4:8], "A-windows-2.png")
sheet(sel[8:], "A-windows-3.png")
small = [x for x in rest if x[1].height <= 260]
big = [x for x in rest if x[1].height > 260]
for i in range(0, len(small), 10):
    sheet(small[i:i + 10], "B-simple-%d.png" % (i // 10 + 1), scale=0.85)
for i in range(0, len(big), 4):
    sheet(big[i:i + 4], "C-grouped-%d.png" % (i // 4 + 1), scale=0.75)
