#!/usr/bin/env python3
"""Draw the MOD GUI screenshot/thumbnail for TooB ML.

The MOD GUI itself is HTML+CSS; mod-ui additionally wants a still image of the
plugin face for the plugin store and the pedalboard. This redraws the same
layout with cairo so the two stay in step.

    python3 tools/modgui/make_toob_ml_images.py src/ToobAmp.lv2/modgui

Needs cairocffi and cairosvg (pip install cairocffi cairosvg).
"""
import io
import math
import os
import sys

import cairocffi as cairo
import cairosvg

W, H = 645, 536
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO_SVG = os.path.join(HERE, "..", "..", "src", "resources", "ToobMLLogo.svg")
# rendered at 2x (512 x 72) and drawn at half size, so it stays sharp
LOGO = cairo.ImageSurface.create_from_png(
    io.BytesIO(cairosvg.svg2png(url=LOGO_SVG, output_width=512)))
PANEL = (0x1c / 255,) * 3
RING = (0xc9 / 255,) * 3
TEXT = (0xed / 255,) * 3
LABEL = (0xb4 / 255,) * 3
LINE = (0x4a / 255,) * 3
GROUP = (0x5f / 255,) * 3
GREEN = (0x35 / 255, 0xcc / 255, 0x38 / 255)


def rounded(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def text(ctx, s, cx, y, size, color, weight=cairo.FONT_WEIGHT_NORMAL):
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, weight)
    ctx.set_font_size(size)
    ext = ctx.text_extents(s)
    ctx.set_source_rgb(*color)
    ctx.move_to(cx - ext[2] / 2 - ext[0], y)
    ctx.show_text(s)


def knob(ctx, cx, cy, angle_deg):
    """Ring with a slot and pointer, as the HTML GUI draws it."""
    s = 60.0 / 64.0
    ctx.save()
    ctx.new_path()
    ctx.translate(cx, cy)
    ctx.rotate(math.radians(angle_deg))
    ctx.set_line_width(9 * s)
    ctx.set_source_rgb(*RING)
    ctx.new_path()
    ctx.arc(0, 0, 21 * s, 0, 2 * math.pi)
    ctx.stroke()
    # slot punched out in the panel colour
    ctx.set_line_width(10 * s)
    ctx.set_source_rgb(*PANEL)
    ctx.move_to(0, 0)
    ctx.line_to(0, -28 * s)
    ctx.stroke()
    # pointer
    ctx.set_line_width(4 * s)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_source_rgb(0xcf / 255, 0xcf / 255, 0xcf / 255)
    ctx.move_to(0, 2 * s)
    ctx.line_to(0, -21 * s)
    ctx.stroke()
    ctx.restore()


def cell(ctx, left, top, label, value, angle):
    cx = left + 50
    text(ctx, label, cx, top + 10, 10, LABEL, cairo.FONT_WEIGHT_BOLD)
    knob(ctx, cx, top + 16 + 30, angle)
    ctx.set_source_rgb(*LINE)
    ctx.set_line_width(1)
    ctx.move_to(left + 7, top + 16 + 60 + 27.5)
    ctx.line_to(left + 93, top + 16 + 60 + 27.5)
    ctx.stroke()
    text(ctx, value, cx, top + 16 + 60 + 24, 13, TEXT)


def group(ctx, x, y, w, h, title):
    ctx.set_source_rgb(*GROUP)
    ctx.set_line_width(1)
    rounded(ctx, x + 0.5, y + 0.5, w, h, 6)
    ctx.stroke()
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(9)
    tw = ctx.text_extents(title)[2]
    ctx.set_source_rgb(*PANEL)
    ctx.rectangle(x + 11, y - 6, tw + 12, 12)
    ctx.fill()
    text(ctx, title, x + 17 + tw / 2, y + 3, 9, LABEL)


def draw(ctx):
    ctx.set_source_rgb(*PANEL)
    ctx.rectangle(0, 0, W, H)
    ctx.fill()

    cell(ctx, 14, 14, "TRIM", "0.00dB", 0)
    cell(ctx, 390, 14, "GAIN", "3.00", -45)
    cell(ctx, 494, 14, "MASTER", "0.00dB", 0)

    # input meter
    ctx.set_source_rgb(0x0a / 255, 0x0a / 255, 0x0a / 255)
    ctx.rectangle(126, 30, 12, 84)
    ctx.fill()
    ctx.set_source_rgb(*GREEN)
    ctx.rectangle(128, 98, 8, 14)
    ctx.fill()

    # model selector and preset selector: rounded boxes, 244 wide, label above each
    def field(label, top, shown, arrow, name):
        text(ctx, label, 272, top - 4, 10, LABEL, cairo.FONT_WEIGHT_BOLD)
        rounded(ctx, 150.5, top + 0.5, 243, 23, 4)
        ctx.set_source_rgb(0x26 / 255, 0x26 / 255, 0x26 / 255)
        ctx.fill_preserve()
        ctx.set_source_rgb(0x5a / 255, 0x5a / 255, 0x5a / 255)
        ctx.set_line_width(1)
        ctx.stroke()
        ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(14)
        ctx.set_source_rgb(*TEXT)
        ctx.move_to(272 - ctx.text_extents(shown)[4] / 2, top + 16)
        ctx.show_text(shown)
        ctx.set_source_rgb(*LABEL)
        ctx.set_line_width(1.6)
        ctx.move_to(374, top + 9)
        ctx.line_to(378, top + 13)
        ctx.line_to(382, top + 9)
        ctx.stroke()

    field("MODEL", 28, "BluesJR", False, True)
    field("PRESET", 90, "Default", True, False)

    group(ctx, 80, 142, 502, 146, "EQ")
    cell(ctx, 92, 152, "BASS", "0.50", 0)
    cell(ctx, 188, 152, "MID", "0.50", 0)
    cell(ctx, 284, 152, "TREBLE", "0.50", 0)

    # frequency response plot
    ctx.set_source_rgb(0, 0, 0)
    ctx.rectangle(378, 155, 160, 95)
    ctx.fill()
    lo, hi = math.log(30), math.log(22050)
    def fx(f):
        return 379 + 158 * (math.log(f) - lo) / (hi - lo)
    ctx.set_line_width(1)
    for dec in (10, 100, 1000, 10000):
        for m in range(1, 10):
            f = m * dec
            if f < 30 or f > 22050:
                continue
            c = 0x3a / 255 if m == 1 else 0x23 / 255
            ctx.set_source_rgb(c, c, c)
            ctx.move_to(round(fx(f)) + 0.5, 156)
            ctx.line_to(round(fx(f)) + 0.5, 249)
            ctx.stroke()
    ctx.set_source_rgb(0x23 / 255, 0x23 / 255, 0x23 / 255)
    for y in (178.25, 224.75):
        ctx.move_to(379, y)
        ctx.line_to(537, y)
        ctx.stroke()
    for f, label in ((100, "100"), (300, "300"), (1000, "1k"), (3000, "3k"), (10000, "10k"), (20000, "20k")):
        text(ctx, label, fx(f), 265, 9, (0xa9 / 255,) * 3)
    text(ctx, "Hz", 458, 277, 9, (0x7d / 255,) * 3)
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(9)
    ctx.set_source_rgb(0xa9 / 255, 0xa9 / 255, 0xa9 / 255)
    ctx.move_to(379, 265)          # "30" starts at the plot's left edge
    ctx.show_text("30")
    for y, label in ((156, "+20"), (202, "0 dB"), (248, "-20")):
        ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(9)
        w = ctx.text_extents(label)[2]
        text(ctx, label, 545 + w / 2, y + 3, 9, (0xa9 / 255,) * 3)
    ctx.set_source_rgb(0x3d / 255, 0x3d / 255, 0x3d / 255)
    ctx.set_line_width(1)
    ctx.move_to(379, 202.5)
    ctx.line_to(537, 202.5)
    ctx.stroke()
    ctx.set_source_rgb(*GREEN)
    ctx.set_line_width(2)
    n = 80
    for i in range(n):
        f = math.exp(math.log(30) + (math.log(22050) - math.log(30)) * i / (n - 1))
        db = 0.0  # all three knobs centred: the plugin bypasses its tone filter
        x, y = 379 + 158 * i / (n - 1), 202.5 - db / 20 * 46.5
        (ctx.move_to if i == 0 else ctx.line_to)(x, y)
    ctx.stroke()

    group(ctx, 170, 312, 302, 148, "TRANSFORMER SAG")
    cell(ctx, 178, 322, "SAG OUT", "0.00", -135)
    cell(ctx, 274, 322, "SAG FEEDBACK", "0.00", -135)
    cell(ctx, 370, 322, "SAGF", "13.0hz", -45)

    # on / off switch (shown "on")
    text(ctx, "ON/OFF", 614, 24, 10, LABEL, cairo.FONT_WEIGHT_BOLD)
    rounded(ctx, 591.5, 48.5, 45, 23, 11.5)
    ctx.set_source_rgb(0x1d / 255, 0x4f / 255, 0x1f / 255)
    ctx.fill_preserve()
    ctx.set_source_rgb(*GREEN)
    ctx.set_line_width(1)
    ctx.stroke()
    ctx.arc(591 + 24 + 9, 48 + 12, 9, 0, 2 * math.pi)
    ctx.set_source_rgb(*GREEN)
    ctx.fill()

    # footer
    ctx.set_source_rgb(0x12 / 255, 0x12 / 255, 0x12 / 255)
    ctx.rectangle(0, H - 48, W, 48)
    ctx.fill()
    ctx.set_source_rgb(0x2e / 255, 0x2e / 255, 0x2e / 255)
    ctx.set_line_width(1)
    ctx.move_to(0, H - 48.5)
    ctx.line_to(W, H - 48.5)
    ctx.stroke()
    # the real TooB ML logo (mark + wordmark, left half of the SVG) and the credit
    ctx.save()
    ctx.rectangle(14, H - 48 + 6, 128, 36)
    ctx.clip()
    ctx.translate(14, H - 48 + 6)
    ctx.scale(0.5, 0.5)
    ctx.set_source_surface(LOGO, 0, 0)
    ctx.paint()
    ctx.restore()
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(14)
    ctx.set_source_rgb(*LABEL)
    ctx.move_to(146, H - 48 + 13 + 15)
    ctx.show_text("made by Robin Davies")

    # outline around the whole plugin, rounded corners
    rounded(ctx, 1, 1, W - 2, H - 2, 14)
    ctx.set_source_rgb(0x5a / 255, 0x5a / 255, 0x5a / 255)
    ctx.set_line_width(2)
    ctx.stroke()


def toob_response_db(f, bass, mid, treble, fs=48000.0, fc=300.0):
    """The plugin's Baxandall/James tone stack in dB (same maths as the GUI script)."""
    clamp = lambda v: min(1.0, max(0.0, v))
    taper = lambda v: math.exp(math.log(10) * (v - 1) * 2)
    Pb, Pt = taper(clamp(bass - mid + 0.5)), taper(clamp(treble - mid + 0.5))
    Pb2, Pt2, PbPt = Pb * Pb, Pt * Pt, Pb * Pt
    a = [9.34E10,
         -2.975E9 * Pb2 + 3.251E9 * Pb + 7.948E8 * Pt + 2.934E8,
         2.344E5 - 7.761E6 * Pb2 + 1.885E7 * PbPt + 8.434E6 * Pb + 1.593e6 * Pt - 1.403e6 * Pt2 - 1.714e7 * Pb2 * Pt,
         -33269 * Pb * Pt2 + 5667 * Pb + 37452 * PbPt - 5311 * Pb2 + 335.3 * (Pt - Pt2)
         - 34433 * Pb2 * Pt + 30250 * Pb2 * Pt2 + 39.6,
         7.381 * (PbPt + Pb2 * Pt2 - Pb * Pt2 - Pb2 * Pt) + 0.8712 * (Pb - Pb2)]
    b = [8.333E10 * Pb + 1.833E9,
         7.083E8 * PbPt - 3.083E8 * Pb2 + 4.794E8 * Pb + 1.558E7 * Pt,
         844320 * Pb - 2.808e6 * Pb2 * Pt + 232280 * Pt + 4.464e6 * PbPt - 754230 * Pb2 - 1.25e6 * Pb * Pt2 - 27500 * Pt2 + 10010,
         220.2 * (Pb - Pb2) + 8310 * PbPt - 7409 * Pb2 * Pt + 100.1 * Pt + 2750 * Pb2 * Pt2 - 60.6 * Pt2 - 3294.5 * Pb * Pt2,
         2.202 * (PbPt - Pb2 * Pt) + 1.331 * (Pb2 * Pt2 - Pb * Pt2)]
    k = 2 * math.pi * fc / math.tan(math.pi * fc / fs)
    s = 1j * k * math.tan(math.pi * f / fs)
    num = sum(b[i] * s ** i for i in range(5))
    den = sum(a[i] * s ** i for i in range(5))
    return 20 * math.log10(abs(num / den)) + (2 * mid - 1) * 15 + 17.41


def render(path, width, height):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, width, height)
    ctx = cairo.Context(surface)
    ctx.scale(width / W, height / H)
    draw(ctx)
    surface.write_to_png(path)
    print("wrote", path, "%dx%d" % (width, height))


if __name__ == "__main__":
    outdir = sys.argv[1] if len(sys.argv) > 1 else "."
    render(outdir + "/screenshot-toob-ml.png", W, H)
    render(outdir + "/thumbnail-toob-ml.png", W // 2, H // 2)
