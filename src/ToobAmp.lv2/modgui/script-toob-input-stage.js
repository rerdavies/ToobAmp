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
    var OUTPUT_PORTS = ['trimOut', 'gate_out', 'lfo'];   // meters etc.: they move on their own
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
    var PLOT = {"kind": "cab", "xLeft": 30.0, "xRight": 22050.0, "yTop": 10.0, "yBottom": -35.0, "loOff": 30.000001, "hiOff": 12999.999999, "trimInResponse": false, "defaults": {"trim": 0.0, "gate_t": -120.0, "locut": 60.0, "bright": 0.0, "brightf": 1300.0, "hicut": 13000.0}};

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

    // ---- frequency response, ported from the plugin's C++ (Filters/*.cpp, ParametricEq.hpp) ----
    var SAMPLE_RATE = 48000;

    function bilinear(freq, b, a) {
        var w0 = freq * 2 * Math.PI, T = 1 / SAMPLE_RATE;
        var k = 1 / Math.tan(w0 * T * 0.5), k2 = k * k;
        var b0 = b[0] - b[1] * k + b[2] * k2, b1 = 2 * b[0] - 2 * b[2] * k2, b2 = b[0] + b[1] * k + b[2] * k2;
        var a0 = a[0] - a[1] * k + a[2] * k2, a1 = 2 * a[0] - 2 * a[2] * k2, a2 = a[0] + a[1] * k + a[2] * k2;
        var s = 1 / a2;
        return { a: [a2 * s, a1 * s, a0 * s], b: [b2 * s, b1 * s, b0 * s] };
    }

    function z_response(c, f) {
        var w = f / SAMPLE_RATE * 2 * Math.PI;
        var c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
        var nr = c.b[0] + c.b[1] * c1 + c.b[2] * c2, ni = c.b[1] * s1 + c.b[2] * s2;
        var dr = c.a[0] + c.a[1] * c1 + c.a[2] * c2, di = c.a[1] * s1 + c.a[2] * s2;
        return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
    }

    var LP_B = [0.8291449788086549, 0, 0], LP_A = [0.8484582463996709, 1.156251050939778, 1];

    function lowpass(fc) { return bilinear(fc, LP_B, LP_A); }
    function highpass(fc) {      // prototype with numerator and denominator reversed
        return bilinear(fc, [LP_B[2], LP_B[1], LP_B[0]], [LP_A[2], LP_A[1], LP_A[0]]);
    }

    function db_to_a(db) { return Math.pow(10, db / 40); }   // Db2Af(db/2)

    function high_shelf(db, fc) {
        var Q = 0.7, A = db_to_a(db), inv = 1 / (Math.sqrt(A) * Q);
        return bilinear(fc, [1, A * inv, A], [1, inv, 1 / A]);
    }

    function low_shelf(db, fc) {
        var Q = 0.7, A = db_to_a(db), s = Math.sqrt(A) / Q;
        return bilinear(fc, [A * A, A * s, A], [1, s, A]);
    }

    function bell(freq, gain_db, Q) {
        var omega = 2 * Math.PI * freq / SAMPLE_RATE, sn = Math.sin(omega), cs = Math.cos(omega);
        var A = Math.pow(10, gain_db / 40), alpha = sn / (2 * Q);
        var b0 = 1 + alpha * A, b1 = -2 * cs, b2 = 1 - alpha * A;
        var a0 = 1 + alpha / A, a1 = -2 * cs, a2 = 1 - alpha / A;
        return { b: [b0 / a0, b1 / a0, b2 / a0], a: [1, a1 / a0, a2 / a0] };
    }

    // The bell filter evaluates z^-1 rather than z; magnitude is identical.
    function bell_response(c, f) {
        var w = f / SAMPLE_RATE * 2 * Math.PI;
        var c1 = Math.cos(w), s1 = -Math.sin(w), c2 = Math.cos(2 * w), s2 = -Math.sin(2 * w);
        var nr = c.b[0] + c.b[1] * c1 + c.b[2] * c2, ni = c.b[1] * s1 + c.b[2] * s2;
        var dr = 1 + c.a[1] * c1 + c.a[2] * c2, di = c.a[1] * s1 + c.a[2] * s2;
        return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
    }
    // Cab Simulator / Input Stage: low cut, high cut, "bright" shelf and (Cab Sim only) a comb
    // filter and the trim (CabSim.cpp, InputStage.cpp, Filters/ShelvingLowCutFilter2.cpp).
    function plot_function (v)
    {
        var lo = v.locut > PLOT.loOff ? bilinear (v.locut, [0, 0, 0.982613364180136], [1.102510328053848, 1.097734328563927, 1]) : null;
        var hi = v.hicut < PLOT.hiOff ? bilinear (v.hicut, LP_B, LP_A) : null;
        var br = null;
        if (v.bright != 0) {
            var g = Math.pow (10, v.bright / 20);
            br = bilinear (v.brightf, [g, Math.sqrt (g / 2), 1], [1, Math.SQRT2, 1]);
        }
        var comb = ('comb' in v);
        var trim_db = ('trim' in v && PLOT.trimInResponse) ? v.trim : 0;
        var ds = comb ? v.comb * 0.5 : 0, dir = 1 - ds, fd = comb ? SAMPLE_RATE / (v.combf * 2) : 0;
        return function (f) {
            var r = 1;
            if (lo) r *= z_response (lo, f);
            if (hi) r *= z_response (hi, f);
            if (br) r *= z_response (br, f);
            if (comb) {
                var wf = f * 2 * Math.PI / SAMPLE_RATE, wd = wf * (fd + 1);
                var re = Math.cos (wf) * dir + Math.cos (wd) * ds, im = Math.sin (wf) * dir + Math.sin (wd) * ds;
                r *= Math.sqrt (re * re + im * im);
            }
            return 20 * Math.log (r) / Math.LN10 + trim_db;
        };
    }

    if (event.type == 'start') {
        try { setup_presets (event.icon); } catch (e) { }
        try { setup_value_fields (event.icon); } catch (e) { }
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
