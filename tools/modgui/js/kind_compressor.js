    // Digital compressor: the static transfer curve (DigitalCompressorDSP.hpp, hard knee, normalised so
    // 0 dBFS stays at 0 dBFS). Trim, Output and Dry/Wet are left out. The orange handle sets the
    // threshold, the green one the ratio.
    var CP = { l: 62 * SC, r: 14 * SC, t: 34 * SC, b: 34 * SC };

    function cp_geom (canvas)
    {
        var W = canvas.width, H = canvas.height;
        return { x0: CP.l, y0: CP.t, w: W - CP.l - CP.r, h: H - CP.t - CP.b };
    }

    function cp_out (T, R, x)
    {
        var s = 1 - 1 / Math.max (1, R);
        return x - Math.max (x - T, 0) * s + Math.max (-T, 0) * s;
    }

    function cp_xr (T) { return T + (0 - T) * 0.6; }

    function cp_px (q, db) { return q.x0 + (db + 60) / 60 * q.w; }
    function cp_py (q, db) { return q.y0 + (0 - db) / 60 * q.h; }

    function plot_handles (canvas, v)
    {
        var q = cp_geom (canvas), T = v.threshold, R = v.ratio, xr = cp_xr (T);
        return [{ k: 'threshold', x: cp_px (q, T), y: cp_py (q, cp_out (T, R, T)) },
                { k: 'ratio', x: cp_px (q, xr), y: cp_py (q, cp_out (T, R, xr)) }];
    }

    function plot_drag (canvas, h, p, v)
    {
        var q = cp_geom (canvas), res = {};
        if (h.k == 'threshold') {
            var T = (p.x - q.x0) / q.w * 60 - 60;
            res.threshold = Math.round (Math.max (-60, Math.min (0, T)) * 10) / 10;
        } else {
            var xr = cp_xr (v.threshold), y = -(p.y - q.y0) / q.h * 60;
            var R = (y >= xr * 0.999) ? 1 : (xr / Math.min (y, -0.01));
            res.ratio = Math.round (Math.max (1, Math.min (20, R)) * 100) / 100;
        }
        return res;
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d'), q = cp_geom (canvas);
        var T = v.threshold, R = v.ratio;
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#0b0f0d';
        g.fillRect (0, 0, W, H);
        g.fillStyle = '#000';
        g.fillRect (q.x0, q.y0, q.w, q.h);
        // threshold zone
        g.fillStyle = 'rgba(224,122,66,0.13)';
        g.fillRect (cp_px (q, T), q.y0, cp_px (q, 0) - cp_px (q, T), q.h);
        g.lineWidth = 1;
        plot_font (g, 10, '#a9a9a9');
        for (var d = -60; d <= 0; d += 12) {
            g.strokeStyle = d == 0 ? '#3d3d3d' : '#232323';
            var gx = Math.round (cp_px (q, d)) + 0.5, gy = Math.round (cp_py (q, d)) + 0.5;
            g.beginPath (); g.moveTo (gx, q.y0); g.lineTo (gx, q.y0 + q.h); g.stroke ();
            g.beginPath (); g.moveTo (q.x0, gy); g.lineTo (q.x0 + q.w, gy); g.stroke ();
            g.textAlign = 'center'; g.textBaseline = 'top';
            g.fillText ('' + d, gx, q.y0 + q.h + 5 * SC);
            g.textAlign = 'right'; g.textBaseline = 'middle';
            g.fillText ('' + d, q.x0 - 6 * SC, gy);
        }
        plot_font (g, 9, '#7d7d7d');
        g.textAlign = 'right'; g.textBaseline = 'bottom';
        g.fillText ('INPUT dBFS', q.x0 + q.w, H - 2 * SC);
        g.textAlign = 'left'; g.textBaseline = 'top';
        g.fillText ('OUTPUT dBFS', 4 * SC, 6 * SC);
        // 1:1 line
        g.setLineDash ([6 * SC, 6 * SC]);
        g.strokeStyle = '#555';
        g.beginPath (); g.moveTo (cp_px (q, -60), cp_py (q, -60)); g.lineTo (cp_px (q, 0), cp_py (q, 0)); g.stroke ();
        g.setLineDash ([]);
        // curve
        g.strokeStyle = '#5fbf8a';
        g.lineWidth = 3 * SC;
        g.lineJoin = 'round';
        g.beginPath ();
        var pts = [-60, T, 0];
        for (var i = 0; i < pts.length; i++) {
            var x = pts[i], y = Math.max (-60, cp_out (T, R, x));
            if (i == 0) g.moveTo (cp_px (q, x), cp_py (q, y)); else g.lineTo (cp_px (q, x), cp_py (q, y));
        }
        g.stroke ();
        // readout
        plot_font (g, 11, '#5fbf8a');
        g.textAlign = 'right'; g.textBaseline = 'top';
        g.fillText ('threshold ' + T.toFixed (1) + ' dB   ratio ' + (R >= 19.995 ? '20' : R.toFixed (1)) + ':1', W - 10 * SC, 8 * SC);
        // handles
        plot_handles (canvas, v).forEach (function (h, n) {
            g.beginPath ();
            g.arc (h.x, h.y, (n == 0 ? 7 : 6) * SC, 0, 2 * Math.PI);
            g.fillStyle = n == 0 ? '#e07a42' : '#5fbf8a';
            g.fill ();
            g.lineWidth = 2 * SC;
            g.strokeStyle = '#fff';
            g.stroke ();
        });
        g.strokeStyle = '#2a2a2a';
        g.lineWidth = 1;
        g.strokeRect (q.x0 + 0.5, q.y0 + 0.5, q.w - 1, q.h - 1);
    }
