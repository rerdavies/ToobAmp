    // ---- plot window ----------------------------------------------------------
    // The plugin's own X11 GUI draws this from a patch property that mod-ui does not
    // deliver, so it is drawn here from the control values, with the same maths.
    var PLOT = @@PLOT@@;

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

