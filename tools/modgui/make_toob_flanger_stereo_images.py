#!/usr/bin/env python3
"""Draw the MOD GUI screenshot/thumbnail for TooB BF-2 Stereo Flanger.

Reuses the drawing helpers of the TooB ML generator, so the two plugins look alike.

    python3 tools/modgui/make_toob_flanger_stereo_images.py src/ToobAmp.lv2/modgui

Needs cairocffi and cairosvg (pip install cairocffi cairosvg).
"""
import io
import math
import os
import sys

import cairocffi as cairo
import cairosvg

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from make_toob_ml_images import GREEN, LABEL, PANEL, cell, rounded, text  # noqa: E402

W, H = 680, 196
LOGO_SVG = os.path.join(HERE, "..", "..", "src", "resources", "ToobFlangerStereoLogo.svg")
# rendered at 2x (600 x 72) and drawn at half size, so it stays sharp
LOGO = cairo.ImageSurface.create_from_png(
    io.BytesIO(cairosvg.svg2png(url=LOGO_SVG, output_width=600)))

# name, default value text, knob angle for the default (value 0..1 -> -135..+135 degrees)
CONTROLS = [("MANUAL", "0.50", 0), ("DEPTH", "0.50", 0), ("RATE", "0.50", 0),
            ("RES", "0.50", 0), ("DRY/WET", "1.00", 135)]


def draw(ctx):
    ctx.set_source_rgb(*PANEL)
    ctx.rectangle(0, 0, W, H)
    ctx.fill()

    for i, (name, value, angle) in enumerate(CONTROLS):
        cell(ctx, 12 + 100 * i, 14, name, value, angle)

    # on / off switch (shown "on"), right column
    text(ctx, "ON/OFF", 596, 24, 10, LABEL, cairo.FONT_WEIGHT_BOLD)
    rounded(ctx, 573.5, 32.5, 45, 23, 11.5)
    ctx.set_source_rgb(0x1d / 255, 0x4f / 255, 0x1f / 255)
    ctx.fill_preserve()
    ctx.set_source_rgb(*GREEN)
    ctx.set_line_width(1)
    ctx.stroke()
    ctx.arc(573 + 24 + 9, 32 + 12, 9, 0, 2 * math.pi)
    ctx.set_source_rgb(*GREEN)
    ctx.fill()

    # preset field under the switch: label above, rounded box with the down arrow
    text(ctx, "PRESET", 596, 90, 10, LABEL, cairo.FONT_WEIGHT_BOLD)
    rounded(ctx, 528.5, 94.5, 135, 23, 4)
    ctx.set_source_rgb(0x26 / 255, 0x26 / 255, 0x26 / 255)
    ctx.fill_preserve()
    ctx.set_source_rgb(0x5a / 255, 0x5a / 255, 0x5a / 255)
    ctx.set_line_width(1)
    ctx.stroke()
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(14)
    ctx.set_source_rgb(0xed / 255, 0xed / 255, 0xed / 255)
    ctx.move_to(596 - ctx.text_extents("Default")[4] / 2, 94 + 16)
    ctx.show_text("Default")
    ctx.set_source_rgb(*LABEL)
    ctx.set_line_width(1.6)
    ctx.move_to(644, 94 + 9)
    ctx.line_to(648, 94 + 13)
    ctx.line_to(652, 94 + 9)
    ctx.stroke()

    # footer: the plugin's logo (mark and name) and the credit
    ctx.set_source_rgb(0x12 / 255, 0x12 / 255, 0x12 / 255)
    ctx.rectangle(0, H - 48, W, 48)
    ctx.fill()
    ctx.set_source_rgb(0x2e / 255, 0x2e / 255, 0x2e / 255)
    ctx.set_line_width(1)
    ctx.move_to(0, H - 48.5)
    ctx.line_to(W, H - 48.5)
    ctx.stroke()
    ctx.save()
    ctx.rectangle(14, H - 48 + 6, 290, 36)
    ctx.clip()
    ctx.translate(14, H - 48 + 6)
    ctx.scale(0.5, 0.5)
    ctx.set_source_surface(LOGO, 0, 0)
    ctx.paint()
    ctx.restore()
    ctx.select_font_face("sans-serif", cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(14)
    ctx.set_source_rgb(*LABEL)
    ctx.move_to(318, H - 48 + 13 + 15)
    ctx.show_text("made by Robin Davies")

    # outline around the whole plugin, rounded corners
    rounded(ctx, 1, 1, W - 2, H - 2, 14)
    ctx.set_source_rgb(0x5a / 255, 0x5a / 255, 0x5a / 255)
    ctx.set_line_width(2)
    ctx.stroke()


def render(path, width, height):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, width, height)
    ctx = cairo.Context(surface)
    ctx.scale(width / W, height / H)
    draw(ctx)
    surface.write_to_png(path)
    print("wrote", path, "%dx%d" % (width, height))


if __name__ == "__main__":
    outdir = sys.argv[1] if len(sys.argv) > 1 else "."
    render(outdir + "/screenshot-toob-flanger-stereo.png", W, H)
    render(outdir + "/thumbnail-toob-flanger-stereo.png", W // 2, H // 2)
