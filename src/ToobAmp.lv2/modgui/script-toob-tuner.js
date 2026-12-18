function (event, funcs)
{
    // Editing a value in its box: the first digit, dot or minus typed replaces the
    // old value (it is cleared first), and Esc cancels the edit and puts the
    // original value back. mod-ui makes the box editable and filters the keys;
    // these listeners run in the capture phase, ahead of its own.
    function setup_value_fields (icon)
    {
        var q = window.jQuery || window.$;
        if (!q) return;
        icon.find ('[mod-role=input-control-value]').each (function () {
            var el = this, jq = q(el);
            if (jq.attr ('data-edit') == '1') return;
            jq.attr ('data-edit', '1');
            var original = '', fresh = false;

            function select_all ()
            {
                var r = document.createRange (), s = window.getSelection ();
                r.selectNodeContents (el);
                s.removeAllRanges ();
                s.addRange (r);
            }
            var justFocused = false;

            el.addEventListener ('focus', function () {
                original = jq.text ();
                fresh = true;
                justFocused = true;
                // mod-ui rewrites the text as it takes focus, so select afterwards
                setTimeout (select_all, 0);
            }, true);
            // the click that focused the box must not collapse the selection again
            el.addEventListener ('mouseup', function (ev) {
                if (!justFocused) return;
                justFocused = false;
                ev.preventDefault ();
                select_all ();
            }, true);

            el.addEventListener ('keydown', function (ev) {
                var k = ev.keyCode;
                if (k == 27)                               // Esc: leave the original value
                {
                    ev.stopImmediatePropagation ();
                    ev.preventDefault ();
                    jq.text (original);
                    fresh = false;
                    el.blur ();
                    return;
                }
                if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                var typing = (k >= 48 && k <= 57) || (k >= 96 && k <= 105) || k == 110 || k == 190 || k == 109 || k == 189;
                if (typing && fresh)
                {
                    jq.text ('');                           // first character replaces the old value
                    var r = document.createRange (), s = window.getSelection ();
                    r.selectNodeContents (el);
                    r.collapse (false);
                    s.removeAllRanges ();
                    s.addRange (r);
                }
                if (k == 8 || k == 46 || k == 37 || k == 39 || typing) fresh = false;
            }, true);
        });
    }


    // Presets. mod-ui puts the plugin's presets in the list; it loads one when the
    // mod-role="presets" element fires "change" with the preset URI as its value, and
    // marks the current one with the class "selected" (also when it was loaded elsewhere).
    // Once a value or selection differs from what the preset set, a save symbol appears in the box.
    var OUTPUT_PORTS = ['FREQ', 'lfo'];   // meters etc.: they move on their own
    var SETTLE_MS = 1500;     // a preset load sends a burst of changes; they don't count as edits

    function preset_state (icon)
    {
        var box = icon.find ('[mod-role=presets]');
        var st = box.data ('toob-state');
        if (!st) {
            st = { values: {}, baseline: {}, settle: 0, dirty: false, name: '' };
            box.data ('toob-state', st);
        }
        return st;
    }

    function show_preset (icon)
    {
        var st = preset_state (icon);
        icon.find ('[toob-role=preset-name]').text (st.name ? st.name : 'Presets');
        // the save symbol shows only while the settings differ from the preset
        icon.find ('[toob-role=preset-save]').toggleClass ('toob-visible', st.dirty);
    }

    // called for every value mod-ui reports (start and change events)
    function track_change (icon, key, value)
    {
        var st = preset_state (icon), now = new Date ().getTime ();
        value = String (value);
        st.values[key] = value;
        if (OUTPUT_PORTS.indexOf (key) >= 0) { return; }
        if (now < st.settle || !(key in st.baseline)) {
            // loading a preset, or the first report of this value: it is the preset's own state
            st.baseline[key] = value;
        } else if (st.baseline[key] !== value && !st.dirty) {
            st.dirty = true;
            show_preset (icon);
        }
    }

    function preset_loaded (icon, name)
    {
        var st = preset_state (icon);
        st.name = name;
        st.dirty = false;
        st.baseline = {};
        for (var k in st.values) { st.baseline[k] = st.values[k]; }
        st.settle = new Date ().getTime () + SETTLE_MS;
        show_preset (icon);
    }

    // Saves the current settings as a preset, through mod-ui's own preset service.
    // A user preset with the same name is replaced; anything else is saved as a new one.
    function save_preset (icon)
    {
        var box = icon.find ('[mod-role=presets]'), list = box.find ('[toob-role=preset-list]');
        var st = preset_state (icon);
        var instance = icon.attr ('mod-instance') || icon.closest ('[mod-instance]').attr ('mod-instance');
        if (!instance) { window.alert ('Cannot save: no plugin instance.'); return; }
        var name = window.prompt ('Save preset as:', st.name || '');
        if (name === null) { return; }
        name = String (name).replace (/^\s+|\s+$/g, '');
        if (name === '') { return; }

        var current = list.find ('.selected').first ();
        var replace = current.length > 0 && current.attr ('mod-path') && current.text () == name;

        function done (resp)
        {
            if (!resp || !resp.ok) { window.alert ('Saving the preset failed.'); return; }
            var item;
            if (replace) {
                item = current;
            } else {
                item = $('<div class="toob-preset-item" mod-role="enumeration-option"></div>').text (name);
                list.append (item);
            }
            item.attr ('mod-uri', resp.uri).attr ('mod-path', resp.bundle);
            list.find ('.selected').removeClass ('selected');
            item.addClass ('selected');
            // what is set now is what the preset holds
            st.name = name;
            st.dirty = false;
            st.baseline = {};
            for (var k in st.values) { st.baseline[k] = st.values[k]; }
            show_preset (icon);
        }
        function failed () { window.alert ('Saving the preset failed.'); }

        if (replace) {
            $.ajax ({ url: '/effect/preset/save_replace' + instance, cache: false, dataType: 'json',
                      data: { uri: current.attr ('mod-uri'), bundle: current.attr ('mod-path'), name: name },
                      success: done, error: failed });
        } else {
            $.ajax ({ url: '/effect/preset/save_new' + instance, cache: false, dataType: 'json',
                      data: { name: name }, success: done, error: failed });
        }
    }

    function setup_presets (icon)
    {
        var box   = icon.find ('[mod-role=presets]');
        var name  = box.find ('[toob-role=preset-name]');
        var list  = box.find ('[toob-role=preset-list]');
        if (box.length == 0) { return; }
        if (box.data ('toob-ready')) { return; }
        box.data ('toob-ready', true);
        preset_state (icon);

        // mod-ui does not always report a change made by hand, so the visible values are
        // compared from the press to the release; the symbol shows only if one differs.
        var before = null;
        var CONTROLS = '[mod-role=input-control-port], [mod-role=input-control-value], [mod-role=input-parameter-value], [mod-role=enumeration-option], .toob-sw, .toob-knob, .toob-plot-live';
        function snapshot ()
        {
            var parts = [];
            icon.find ('[mod-role=input-control-value], [mod-role=input-parameter-value], .mod-enumerated-selected').each (function () { parts.push ($(this).text ()); });
            icon.find ('[mod-role=input-control-port]').each (function () { parts.push ($(this).attr ('class') + $(this).attr ('mod-port-value')); });
            return parts.join ('|');
        }
        icon.on ('mousedown touchstart', CONTROLS, function (e) {
            before = $(e.target).closest ('[mod-role=presets], [mod-role=bypass]').length == 0 ? snapshot () : null;
        });
        $(document).on ('mouseup touchend', function () {
            if (before === null) { return; }
            var was = before;
            before = null;
            setTimeout (function () {
                var st = preset_state (icon);
                if (st.dirty || new Date ().getTime () < st.settle || snapshot () === was) { return; }
                st.dirty = true;
                show_preset (icon);
            }, 80);
        });

        function close_list () { list.removeClass ('toob-open'); }

        box.find ('[toob-role=preset-save]').on ('click', function (e) {
            e.stopPropagation ();
            close_list ();
            save_preset (icon);
        });

        name.on ('click', function (e) {
            e.stopPropagation ();
            list.toggleClass ('toob-open');
        });
        list.on ('click', '[mod-role=enumeration-option]', function (e) {
            e.stopPropagation ();
            var item = $(this);
            box[0].value = item.attr ('mod-uri');
            list.find ('.selected').removeClass ('selected');
            item.addClass ('selected');
            preset_loaded (icon, item.text ());
            box.trigger ('change');
            close_list ();
        });
        // click anywhere else closes the list
        $(document).on ('click', function (e) {
            if ($(e.target).closest (box).length == 0) { close_list (); }
        });
        // a preset that mod-ui marks as current (loaded elsewhere, or restored with the pedalboard)
        function follow ()
        {
            var sel = list.find ('.selected');
            if (sel.length > 0 && sel.first ().text () != preset_state (icon).name) {
                preset_loaded (icon, sel.first ().text ());
            }
        }
        if (window.MutationObserver) {
            list.find ('[mod-role=enumeration-option]').each (function () {
                new MutationObserver (follow).observe (this, { attributes: true, attributeFilter: ['class'] });
            });
        }
        follow ();
    }

    // ---- plot window ----------------------------------------------------------
    // The plugin's own X11 GUI draws this from a patch property that mod-ui does not
    // deliver, so it is drawn here from the control values, with the same maths.
    var PLOT = {"kind": "tuner", "xLeft": 30, "xRight": 22050, "yTop": 10, "yBottom": -35, "defaults": {"FREQ": -1}};

    function plot_values (icon)
    {
        var v = icon.data ('toobVals');
        if (!v) { v = {}; for (var k in PLOT.defaults) { v[k] = PLOT.defaults[k]; } icon.data ('toobVals', v); }
        return v;
    }

    function plot_store (icon, key, value)
    {
        if (key in PLOT.defaults) {
            plot_values (icon)[key] = parseFloat (value);
            plot_redraw (icon);
        }
    }

    // The window is drawn like the one on the TooB ML: a black window with a dark grid and a green
    // curve, the frequency scale (Hz) below it and the level scale (dB) at its right.
    var SC = 2, RIGHT = 26 * SC, BELOW = 24 * SC;     // the canvas has twice the CSS resolution

    function plot_font (g, size, color)
    {
        g.font = (size * SC) + 'px Roboto, Helvetica, Arial, sans-serif';
        g.fillStyle = color;
    }

    function plot_curve (icon, canvas, fn)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var PW = W - RIGHT, PH = H - BELOW;
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#000';
        g.fillRect (0, 0, PW, PH);
        var lnL = Math.log (PLOT.xLeft), lnR = Math.log (PLOT.xRight);
        var fx = function (f) { return (Math.log (f) - lnL) / (lnR - lnL) * PW; };
        // the level range grows (in 10 dB steps) when the curve would leave the window
        var top = PLOT.yTop, bottom = PLOT.yBottom, ds = [];
        if (fn) {
            var hi = -1000, lo = 1000;
            for (var qx = 0; qx <= PW; qx += 2) {
                var qd = fn (Math.exp (lnL + (lnR - lnL) * qx / PW));
                if (!(qd > -200)) qd = -200;
                ds.push (qd);
                if (qd > -200) { if (qd > hi) hi = qd; if (qd < lo) lo = qd; }
            }
            if (hi > -1000) {
                top = Math.min (60, Math.max (top, Math.ceil (hi / 10) * 10));
                bottom = Math.max (-90, Math.min (bottom, Math.floor (lo / 10) * 10));
            }
        }
        var span = top - bottom, step = span > 60 ? 20 : 10;
        while (span / step * 14 * SC > PH) step *= 2;
        var fy = function (db) { return (top - db) / span * PH; };
        g.lineWidth = 1;
        for (var decade = 1; decade <= 10000; decade *= 10) {
            for (var m = 1; m < 10; m++) {
                var f = decade * m;
                if (f < PLOT.xLeft || f > PLOT.xRight) continue;
                g.strokeStyle = (m == 1) ? '#3a3a3a' : '#232323';
                var x = Math.round (fx (f)) + 0.5;
                g.beginPath (); g.moveTo (x, 0); g.lineTo (x, PH); g.stroke ();
            }
        }
        for (var db = Math.ceil (bottom / step) * step; db <= top; db += step) {
            var y = Math.round (fy (db)) + 0.5;
            g.strokeStyle = db == 0 ? '#3d3d3d' : '#232323';
            g.beginPath (); g.moveTo (0, y); g.lineTo (PW, y); g.stroke ();
        }
        if (fn) {
            g.strokeStyle = '#35cc38';
            g.lineWidth = 2 * SC;
            g.lineJoin = 'round';
            g.beginPath ();
            for (var px = 0, k = 0; px <= PW; px += 2, k++) {
                var py = fy (ds[k]);
                if (py < -4) py = -4; else if (py > PH + 4) py = PH + 4;
                if (px == 0) g.moveTo (px, py); else g.lineTo (px, py);
            }
            g.stroke ();
        }
        // the window's border, over the curve
        g.strokeStyle = '#2a2a2a';
        g.lineWidth = 1;
        g.strokeRect (0.5, 0.5, PW - 1, PH - 1);
        // frequency scale
        plot_font (g, 9, '#a9a9a9');
        g.textBaseline = 'top';
        [30, 100, 300, 1000, 3000, 10000, 20000].forEach (function (f) {
            if (f < PLOT.xLeft || f > PLOT.xRight) return;
            var label = f >= 1000 ? (f / 1000) + 'k' : '' + f;
            if (f == PLOT.xLeft) { g.textAlign = 'left'; g.fillText (label, 1 * SC, PH + 3 * SC); }
            else { g.textAlign = 'center'; g.fillText (label, fx (f), PH + 3 * SC); }
        });
        plot_font (g, 9, '#7d7d7d');
        g.textAlign = 'center';
        g.fillText ('Hz', PW / 2, PH + 14 * SC);
        // level scale
        plot_font (g, 9, '#a9a9a9');
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        for (var l = Math.ceil (bottom / step) * step; l <= top; l += step) {
            var ly = Math.min (PH - 5 * SC, Math.max (5 * SC, fy (l)));
            g.fillText (l == 0 ? '0 dB' : (l > 0 ? '+' + l : '' + l), PW + 5 * SC, ly);
        }
    }

    // Dragging the handles of a window (plot_handles / plot_drag come from the window's own code)
    function plot_bind (icon, funcs)
    {
        if (typeof plot_handles != 'function') return;
        icon.find ('canvas[toob-role=response]').each (function () {
            var canvas = this, drag = null;
            function pos (e)
            {
                var r = canvas.getBoundingClientRect (), t = (e.touches && e.touches.length) ? e.touches[0] : e;
                return { x: (t.clientX - r.left) * canvas.width / r.width, y: (t.clientY - r.top) * canvas.height / r.height };
            }
            function down (e)
            {
                var p = pos (e), best = null, bd = 20 * SC;
                plot_handles (canvas, plot_values (icon)).forEach (function (h) {
                    var d = Math.sqrt ((h.x - p.x) * (h.x - p.x) + (h.y - p.y) * (h.y - p.y));
                    if (d < bd) { bd = d; best = h; }
                });
                if (!best) return;
                drag = best;
                e.preventDefault ();
                e.stopPropagation ();
            }
            function move (e)
            {
                if (!drag) return;
                var set = plot_drag (canvas, drag, pos (e), plot_values (icon));
                for (var k in set) {
                    if (funcs && funcs.set_port_value) funcs.set_port_value (k, set[k]);
                    plot_store (icon, k, set[k]);
                }
                e.preventDefault ();
            }
            function up () { drag = null; }
            canvas.addEventListener ('mousedown', down);
            canvas.addEventListener ('touchstart', down);
            document.addEventListener ('mousemove', move);
            document.addEventListener ('touchmove', move);
            document.addEventListener ('mouseup', up);
            document.addEventListener ('touchend', up);
        });
    }

    function plot_redraw (icon)
    {
        icon.find ('canvas[toob-role=response]').each (function () {
            try {
                if (typeof plot_custom == 'function') { plot_custom (this, plot_values (icon)); }
                else { plot_curve (icon, this, plot_function (plot_values (icon))); }
            } catch (e) { }
        });
        icon.find ('canvas[toob-role=tuner]').each (function () {
            try { tuner_draw (this, plot_values (icon)); } catch (e) { }
        });
    }

    // Tuner window, six displays: a needle and five strobes. FREQ is the detected note as a
    // (fractional) MIDI note number, -1 when nothing is heard. A strobe's stripes drift with the
    // error in cents and stand still when the note is in tune.
    var TUNER_MODES = ['Needle', '2 Bands', 'Wide', 'Octaves', 'Chevrons', 'Ring'];
    var TUNER_DRIFT = 6000;          // stripe speed in canvas pixels per second and semitone of error

    function tuner_mode (canvas)
    {
        var m = parseInt (canvas.getAttribute ('data-mode'), 10);
        return (m >= 0 && m < TUNER_MODES.length) ? m : 0;
    }

    function tuner_color (offset)
    {
        var a = Math.abs (offset);
        return a < 0.03 ? '#2ee35a' : a < 0.15 ? '#d9c52e' : '#d9482e';
    }

    function tuner_stripes (g, x, y, w, h, period, phase, color, duty)
    {
        g.save ();
        g.beginPath (); g.rect (x, y, w, h); g.clip ();
        g.fillStyle = color;
        var s = ((phase % period) + period) % period;
        for (var X = x - period + s; X < x + w; X += period) g.fillRect (X, y, period * duty, h);
        g.restore ();
    }

    function tuner_backdrop (g, W, H)
    {
        var bg = g.createLinearGradient (0, 0, 0, H);
        bg.addColorStop (0, '#151515'); bg.addColorStop (0.10, '#303030'); bg.addColorStop (1, '#323232');
        g.fillStyle = bg;
        g.fillRect (0, 0, W, H);
        var left = g.createLinearGradient (0, 0, W * 0.05, 0);
        left.addColorStop (0, 'rgba(0,0,0,0.55)'); left.addColorStop (1, 'rgba(0,0,0,0)');
        g.fillStyle = left;
        g.fillRect (0, 0, W * 0.05, H);
    }

    function tuner_label (g, W, H, nearest, offset)
    {
        var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        g.fillStyle = 'rgba(170,170,170,0.55)';
        g.font = 'bold ' + Math.round (H * 0.30) + 'px Roboto, Helvetica, Arial, sans-serif';
        g.textBaseline = 'alphabetic';
        var name = names[nearest % 12] + (Math.floor (nearest / 12) - 1);
        var s = (offset < 0 ? '-' : '+') + Math.abs (offset).toFixed (2).replace (/^0/, '');
        g.textAlign = 'right'; g.fillText (name, W / 2 - W * 0.02, H * 0.93);
        g.textAlign = 'left';  g.fillText (s, W / 2 + W * 0.02, H * 0.93);
    }

    function tuner_strobe (canvas, mode, have, offset)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var k = H / 392, ph = canvas.toobPhase || 0, X = 24 * k, BW = W - 2 * X;
        var color = have ? tuner_color (offset) : '#4a4a4a';
        var ref = '#6f6f6f';
        if (mode == 1) {
            tuner_stripes (g, X, 30 * k, BW, 70 * k, 36 * k, 0, ref, 0.5);
            tuner_stripes (g, X, 106 * k, BW, 70 * k, 36 * k, ph, color, 0.5);
        } else if (mode == 2) {
            tuner_stripes (g, X, 24 * k, BW, 122 * k, 28 * k, ph, color, 0.5);
        } else if (mode == 3) {
            for (var b = 0, f = 1; b < 3; b++, f *= 2)
                tuner_stripes (g, X, (24 + b * 46) * k, BW, 38 * k, 72 * k / f, ph * f, color, 0.5);
        } else if (mode == 4) {
            var dir = offset > 0.005 ? 1 : offset < -0.005 ? -1 : 0, P = 60 * k, top = 24 * k, hh = 122 * k;
            var shift = (have && Math.abs (offset) > 0.03) ? ph : 0, s = ((shift % P) + P) % P;
            g.save ();
            g.beginPath (); g.rect (X, top, BW, hh); g.clip ();
            g.fillStyle = color;
            for (var x = X - P + s; x < X + BW; x += P) {
                if (!have || dir == 0) { g.fillRect (x + 20 * k, top + 36 * k, 14 * k, hh - 72 * k); continue; }
                var a = x, c = x + 34 * k, t = 14 * k;
                g.beginPath ();
                g.moveTo (dir > 0 ? a : c, top); g.lineTo (dir > 0 ? c : a, top + hh / 2); g.lineTo (dir > 0 ? a : c, top + hh);
                g.lineTo (dir > 0 ? a + t : c - t, top + hh); g.lineTo (dir > 0 ? c + t : a - t, top + hh / 2);
                g.lineTo (dir > 0 ? a + t : c - t, top); g.closePath (); g.fill ();
            }
            g.restore ();
        } else {
            var cx = W / 2, cy = H * 0.33, R = H * 0.22, N = 24;
            g.fillStyle = '#262626';
            g.beginPath (); g.arc (cx, cy, R + 14 * k, 0, 7); g.fill ();
            for (var j = 0; j < N; j++) {
                var a0 = j / N * 6.2832 + ph * 0.004 * k * 2, a1 = a0 + 3.1416 / N;
                g.fillStyle = color;
                g.beginPath (); g.arc (cx, cy, R + 12 * k, a0, a1); g.arc (cx, cy, R - 12 * k, a1, a0, true); g.closePath (); g.fill ();
            }
            g.fillStyle = '#262626';
            g.beginPath (); g.arc (cx, cy, R - 14 * k, 0, 7); g.fill ();
        }
    }

    function tuner_draw (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        tuner_backdrop (g, W, H);
        var note = v.FREQ;
        var have = note >= 0;
        var nearest = have ? Math.round (note) : 0;
        var offset = have ? note - nearest : 0;           // semitones, -0.5 .. +0.5
        var mode = tuner_mode (canvas);
        if (mode > 0) {
            tuner_strobe (canvas, mode, have, offset);
            if (have) tuner_label (g, W, H, nearest, offset);
            return;
        }
        var cx = W / 2, cy = H * 1.45, Rx = W * 0.92 / 2 / Math.sin (0.55), Ry = H * 1.3, AMAX = 0.55;
        var pt = function (a, k) { return [cx + Math.sin (a) * Rx * k, cy - Math.cos (a) * Ry * k]; };
        // ticks: 11 of them, -50 .. +50 cents
        for (var i = -5; i <= 5; i++) {
            var a = i / 5 * AMAX, p0 = pt (a, i == 0 ? 0.80 : 0.88), p1 = pt (a, 0.97);
            g.strokeStyle = i == 0 ? '#9a9a9a' : '#6f6f6f';
            g.lineWidth = i == 0 ? 5 : 3;
            g.beginPath (); g.moveTo (p0[0], p0[1]); g.lineTo (p1[0], p1[1]); g.stroke ();
        }
        if (have) tuner_label (g, W, H, nearest, offset);
        // needle: green tapered pointer, hard left when there is no note
        var ang = have ? Math.max (-AMAX * 1.1, Math.min (AMAX * 1.1, offset * 2 * AMAX)) : -AMAX * 1.12;
        var n0 = pt (ang, 0.55), n1 = pt (ang, 1.03);
        var dx = n1[0] - n0[0], dy = n1[1] - n0[1], len = Math.sqrt (dx * dx + dy * dy);
        var nx = -dy / len, ny = dx / len, w0 = 11, w1 = 2.5;
        g.fillStyle = '#2ee35a';
        g.beginPath ();
        g.moveTo (n0[0] + nx * w0, n0[1] + ny * w0); g.lineTo (n1[0] + nx * w1, n1[1] + ny * w1);
        g.lineTo (n1[0] - nx * w1, n1[1] - ny * w1); g.lineTo (n0[0] - nx * w0, n0[1] - ny * w0);
        g.closePath ();
        g.fill ();
        g.strokeStyle = 'rgba(0,0,0,0.45)';
        g.lineWidth = 2;
        g.stroke ();
    }

    // Keeps the strobes moving: the stripes advance with the error between FREQ updates.
    function tuner_animate (icon)
    {
        icon.find ('canvas[toob-role=tuner]').each (function () {
            var canvas = this;
            if (canvas.toobAnim) return;
            canvas.toobAnim = true;
            var last = null;
            function frame (ts)
            {
                if (!document.body.contains (canvas)) { canvas.toobAnim = false; return; }
                requestAnimationFrame (frame);
                if (last !== null && ts - last < 33) return;
                var dt = last === null ? 0 : (ts - last) / 1000;
                last = ts;
                if (tuner_mode (canvas) == 0) return;
                var v = plot_values (icon);
                if (v.FREQ >= 0) canvas.toobPhase = (canvas.toobPhase || 0) + (v.FREQ - Math.round (v.FREQ)) * TUNER_DRIFT * dt;
                try { tuner_draw (canvas, v); } catch (e) { }
            }
            requestAnimationFrame (frame);
        });
    }

    // The DISPLAY selector. The choice is kept in the browser.
    function tuner_setup (icon)
    {
        var canvas = icon.find ('canvas[toob-role=tuner]')[0];
        if (!canvas || icon.data ('toobDisplayBound')) return;
        icon.data ('toobDisplayBound', true);
        var mode = 0;
        try { mode = parseInt (window.localStorage.getItem ('toobTunerDisplay'), 10) || 0; } catch (e) { }
        function show (m)
        {
            m = ((m % TUNER_MODES.length) + TUNER_MODES.length) % TUNER_MODES.length;
            canvas.setAttribute ('data-mode', m);
            icon.find ('[toob-role=display-name]').text (TUNER_MODES[m]);
            try { window.localStorage.setItem ('toobTunerDisplay', m); } catch (e) { }
            try { tuner_draw (canvas, plot_values (icon)); } catch (e) { }
        }
        function step (d) { return function (ev) { ev.preventDefault (); ev.stopPropagation (); show (tuner_mode (canvas) + d); }; }
        icon.find ('[toob-role=display-prev]').on ('click', step (-1));
        icon.find ('[toob-role=display-next]').on ('click', step (1));
        icon.find ('[toob-role=display-name]').on ('click', step (1));
        icon.find ('.toob-disp').on ('mousedown touchstart', function (ev) { ev.stopPropagation (); });
        show (mode);
        tuner_animate (icon);
    }

    if (event.type == 'start') {
        try { setup_presets (event.icon); } catch (e) { }
        try { setup_value_fields (event.icon); } catch (e) { }
        try { tuner_setup (event.icon); } catch (e) { }
        try { plot_redraw (event.icon); } catch (e) { }
        if (event.ports) {
            for (var i = 0; i < event.ports.length; i++) {
                track_change (event.icon, event.ports[i].symbol, event.ports[i].value);
                plot_store (event.icon, event.ports[i].symbol, event.ports[i].value);
            }
        }
    } else if (event.type == 'change') {
        track_change (event.icon, event.uri || event.symbol, event.value);
        plot_store (event.icon, event.symbol, event.value);
    }
}
