# MOD GUIs for ToobAmp (mod-ui / pi-Stomp)

Upstream ToobAmp targets PiPedal, which builds its web UI from the LV2
metadata, and ships a native lv2c/Cairo X11 UI for X11 hosts. mod-ui (and
therefore pi-Stomp) can do neither: it is a web UI and needs an HTML GUI
declared with `modgui:gui`. Without one it falls back to its generic
auto-generated control strip.

This branch adds those GUIs, one plugin at a time, reproducing the layout of
each plugin's Cairo UI.

## Done

| Plugin | GUI |
|---|---|
| TooB ML Amplifier (`toob-ml`) | `src/ToobAmp.lv2/modgui/icon-toob-ml.html` |
| TooB BF-2 Stereo Flanger (`toob-flanger-stereo`) | `src/ToobAmp.lv2/modgui/icon-toob-flanger-stereo.html` |

## Conventions for every plugin GUI

- **Presets**: a drop-down (footer, or under the model box in ToobML) (`mod-role="presets"`). It lists `effect.presets`, opens upwards,
  and loads a preset by firing `change` with the preset URI as its value. The current preset shows its name. The save symbol is always at the left of the box and lights up green once a value or the model was changed by hand; it asks for a name and saves through mod-ui (a user preset with that name is replaced, anything else is saved as new).

* **Credit line.** The footer shows the plugin's logo followed by "made by Robin Davies": the
  plugin's logo (the SVGs in `src/resources/`, copied into `modgui/img/`) followed
  by the credit text. Use that logo, not a symbol character: a character the
  browser's font lacks shows as an empty box.
* **Drag handle.** Every template needs an element with `mod-role="drag-handle"`
  filling the panel, *under* the controls. Without one mod-ui makes the plugin
  immovable. Give decorative elements `pointer-events: none` so a click on them
  reaches the handle. The handle **must** have the class
  `mod-drag-handle` as well: mod-ui zooms into a plugin only when the click lands on an
  element with that class. mod-ui styles the class with `z-index: 20`, which would cover
  the controls, so force it back with `.<plugin> .<own-handle-class>.mod-drag-handle { z-index: 1 !important }`
  and give every control a higher z-index.
* **Model box.** A click anywhere on the file-name box opens the list. No "..."
  decoration; just the folder button on the left.
* **Response plots.** A plot the native UI fills from an atom port cannot be read by a
  modgui, so draw it in the script from the knob values, using the same maths as the
  DSP (ToobML: `toob_response_db` in `script-toob-ml.js`, checked against the plugin's
  C++ to 0.0000 dB). Update it on every `change` event for those knobs. Give it axes: a log frequency grid
  with labels (100, 300, 1k, 3k, 10k) under it and dB labels at its side.
* **Editing a value.** A click selects the whole value (highlighted); the first digit, dot or minus typed clears the
  old value, and Esc cancels the edit and restores the original (`setup_value_fields`).
* **On/off switch.** An element with `mod-role="bypass"` containing one with
  `mod-role="bypass-light"`; mod-ui toggles the bypass and gives the light the class `on`
  while the plugin is active and `off` while it is bypassed. ToobML uses a green pill
  toggle at the top right (a power-symbol button would look like the knobs). Keep it above the drag handle.
* **Audio jacks.** Use the standard `mod-pedal-input` / `mod-pedal-output` wrappers
  with the `{{#effect.ports.audio.input}}` / `.output` loops, as in the Ratatouille
  GUI. Hand-placed jacks come out wrong.
* **File browsing.** A plugin with a file parameter uses the folder browser in
  `script-toob-ml.js` (`setup_browser`), which is the one in the Ratatouille GUI:
  it starts in the loaded file's folder, can go up as far as `user-files` and down
  into any folder below it. Copy that function and the `.mod-folder-btn` /
  `.mod-browser-row` rules from the stylesheet.

## How a plugin GUI is put together

* `src/ToobAmp.lv2/modgui/icon-<name>.html` — the face. Knobs are
  `mod-role="input-control-port"` with `mod-widget="film"` and
  `mod-widget-rotation="270"`, which makes mod-ui rotate the element with a CSS
  transform over ±135°, so the knob can be drawn as inline SVG and needs no
  film-strip sprite. Readouts are `mod-role="input-control-value"`.
* `src/ToobAmp.lv2/modgui/stylesheet-<name>.css` — all rules scoped under the
  template's own root class.
* `src/ToobAmp.lv2/modgui/script-<name>.js` — a bare anonymous function, used
  for anything the host has to drive (meters, controls the plugin enables or
  disables).
* The `modgui:gui` block goes in the plugin's own `ttl.in` file. Output ports
  only reach the GUI if they are listed in `modgui:monitoredOutputs`.
* `tools/modgui/make_toob_ml_images.py` draws the screenshot and thumbnail with
  cairo, so the still images follow the same layout as the HTML. It needs `cairocffi` and
  `cairosvg`.

## File parameters

mod-ui resolves `mod:fileTypes` against a fixed list of known types
(`mod/webserver.py`), each mapped to a folder under the user-files directory:

* `nammodel` → *NAM Models*, `.nam`
* `aidadspmodel` → *Aida DSP Models*, `.aidax` and `.json`
* `cabsim` / `ir` → *Speaker Cabinets IRs* / *Reverb IRs*

Unknown type names are ignored. ToobML's upstream `"json,mlmodels"` therefore
matched nothing, and the model browser came up empty. It now declares the same
type `"aidadspmodel"` (AIDA-X `.json` / `.aidax`, the only files ToobML can read; `.nam` captures
belong to the Neural Amp Modeler plugin and made ToobML mute its output), and the file
selector uses mod-ui's `custom-select-path` widget with the same markup, so
both the mod-ui page and the pi-Stomp hardware display list the same files.

TooB ML loads GuitarML/RTNeural `.json` models; `.nam` captures are listed
because the file types are shared with the other model loaders, but they belong
to TooB Neural Amp Modeler.

The 34 factory models in `src/ToobAmp.lv2/models/tones` live inside the bundle,
where mod-ui does not look. Copy them into the user-files tree to see them in
the browser.

## Generated GUIs for all other plugins

`tools/modgui/generate_toob_guis.py` builds a MOD GUI for every plugin except the hand-made ToobML and
BF-2 Stereo Flanger. It reads the plugin TTL, follows the original port groups (titled frames), appends
a `modgui:gui` block to `ttl.in/<Plugin>.ttl.in` and writes icon/stylesheet/script/screenshot/thumbnail
files into `src/ToobAmp.lv2/modgui/`. Run `python3 -I tools/modgui/generate_toob_guis.py [plugin-tail ...]`
(`SKIP_IMAGES=1` skips screenshots). Regenerate all plugins after `git checkout src/ToobAmp.lv2/ttl.in`.

Frequency windows (Hz horizontal, dB vertical, as in ToobML) are drawn in JS from the control values
(`tools/modgui/js/plot_*.js`, `kind_*.js`), ported from the C++ filters: Parametric EQ, 3-Band EQ, Tone,
CabSim, Input Stage; Tremolo has an LFO window; Tuner has a needle fed by the FREQ port.
Layout: window on top with ON/OFF + PRESET beside it (CabSim style).

Not done: Tone Stack and NAM windows, Power Stage 2 curves, VU bars (need DSP output ports),
Looper LEDs.

### Layout rules added later
- File boxes sit inside their titled frame when a plugin has one frame per file (Cab IR).
- `RIGHT_ABOVE`: ON/OFF + PRESET above a named frame (NAM, Calibration). `STACKED`: one row per section, switch right of the first (Noise Gate). The Spectrum and Tuner windows sit above one row of controls, 196 px high.
- Frequency windows grow in 10 dB steps so a curve never leaves the box.
- Tone Stack window ported from LsNumerics (checked against the C++ to 0.0003 dB); Warmer shows the wave-shaper curve (triode table in `tools/modgui/data/tube_curve.json`).
- Footer shows (Mono)/(Stereo) for plugins that come in two versions. Sockets are centred per side. Preset list opens downward.
- PRESET sits 20 px higher (right under ON/OFF). The duplicate BYPASS switch is gone (ON/OFF is the bypass port); Tails stays.
- Transport ports (`stop*`, `record*`, `play*`, `pause`, Looper One `control`) are big icon buttons (`.toob-btn`), not switches: Loopers, Player, Recorders.
- `custom_layout()`: Digital Compressor and Graphic EQ have a strip with ON/OFF + PRESET, a full-width window (`WIDE_TOP`) and one row of knobs; Input Stage has the window top left, EQ frame below it, TRIM and GATE T under PRESET.
- Draggable windows (`LIVE_PLOTS`, `plot_bind` in `plot_draw.js`): Compressor (orange = threshold, green = ratio; static hard-knee curve with the plugin's normalising makeup, without Trim/Volume/Dry-Wet) and Graphic EQ (a dot per band, peaking filters as in `GraphicEq.hpp`, not the Holters filter the plugin actually uses). Dragging calls `funcs.set_port_value`; not tested in a real mod-ui.
- Multi-Tap Delay (mono and stereo): the four TAPs are stacked rows (3 / 4 knobs), ON/OFF, PRESET, DIRECT, MASTER and TAILS in a column on the right (`custom_layout`).

### Spectrum Analyzer (needs the patched plugin)
The original plugin sends its trace as an SVG-path tuple, which mod-host does not forward, and it
only runs once the original GUI switches it on. `src/SpectrumAnalyzer.cpp` therefore also offers
`toob#spectrumTextEnable` (writable Bool; the MOD GUI sets it) and `toob#spectrumValues` (readable
Float vector: 200 plot heights of the trace, then 200 of the hold line). With the switch off the
plugin behaves as before, so the PiPedal display is unaffected. Saving a pedalboard stores the switch,
so the first time the GUI turns it on mod-ui shows the pedalboard as modified.
- Digital and OTA Compressor: a square 400 px window left, ON/OFF + PRESET top right, knobs in two rows of three. Digital: hard-knee curve, reticule = threshold, dot = ratio. OTA (MXR Dyna Comp model, no threshold or ratio): steady 1 kHz output level against input level from the `DynaCompDSP.hpp` envelope equations; the reticule at -45 dB in sets Sensitivity, Release changes how far the envelope pulls the gain down. Shared drawing in `kind_comp_draw.js`.
