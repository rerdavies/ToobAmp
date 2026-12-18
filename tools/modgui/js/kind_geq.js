    // Graphic EQ: seven peaking filters one octave apart (GraphicEq.hpp), then the output level.
    var GEQ_SYM = ['gain_100hz', 'gain_200hz', 'gain_400hz', 'gain_800hz', 'gain_1600hz', 'gain_3200hz', 'gain_6400hz'];
    var GEQ_F = [100, 200, 400, 800, 1600, 3200, 6400];
    var GQ = 2.871 / 2.05, GFS = 48000;
    var GL = 40 * SC, GR = 12 * SC, GT = 12 * SC, GB = 24 * SC;

    function geq_geom (canvas)
    {
        var W = canvas.width, H = canvas.height;
        return { x0: GL, y0: GT, w: W - GL - GR, h: H - GT - GB };
    }

    function geq_peak (f, fc, db)
    {
        var V = Math.pow (10, db / 20), K = Math.tan (Math.PI * fc / GFS), K2 = K * K;
        var b0 = 1 + V * K / GQ + K2, b1 = 2 * (K2 - 1), b2 = 1 - V * K / GQ + K2;
        var a0 = 1 + K / GQ + K2, a1 = b1, a2 = 1 - K / GQ + K2;
        var w = 2 * Math.PI * f / GFS, c1 = Math.cos (w), s1 = Math.sin (w), c2 = Math.cos (2 * w), s2 = Math.sin (2 * w);
        var nr = b0 + b1 * c1 + b2 * c2, ni = b1 * s1 + b2 * s2, dr = a0 + a1 * c1 + a2 * c2, di = a1 * s1 + a2 * s2;
        return 10 * Math.log ((nr * nr + ni * ni) / (dr * dr + di * di)) / Math.LN10;
    }

    function geq_db (v, f)
    {
        var d = v.level || 0;
        for (var i = 0; i < 7; i++) { d += geq_peak (f, GEQ_F[i], v[GEQ_SYM[i]] || 0); }
        return d;
    }

    function geq_range (v)
    {
        var m = 15;
        for (var i = 0; i < 7; i++) { m = Math.max (m, Math.abs ((v[GEQ_SYM[i]] || 0) + (v.level || 0))); }
        for (var f = 20; f <= 20000; f *= 1.1) { m = Math.max (m, Math.abs (geq_db (v, f))); }
        return Math.min (60, Math.ceil (m / 15) * 15);
    }

    function geq_x (q, f) { return q.x0 + Math.log (f / 20) / Math.log (1000) * q.w; }
    function geq_y (q, r, db) { return q.y0 + (r - db) / (2 * r) * q.h; }

    function plot_handles (canvas, v)
    {
        var q = geq_geom (canvas), r = geq_range (v);
        return GEQ_SYM.map (function (s, i) {
            return { k: s, x: geq_x (q, GEQ_F[i]), y: geq_y (q, r, (v[s] || 0) + (v.level || 0)) };
        });
    }

    function plot_drag (canvas, h, p, v)
    {
        var q = geq_geom (canvas), r = geq_range (v), res = {};
        var db = r - (p.y - q.y0) / q.h * 2 * r - (v.level || 0);
        res[h.k] = Math.round (Math.max (-15, Math.min (15, db)) * 2) / 2;
        return res;
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d'), q = geq_geom (canvas), r = geq_range (v);
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#101010';
        g.fillRect (q.x0, q.y0, q.w, q.h);
        g.lineWidth = 1;
        plot_font (g, 10, '#999');
        for (var d = -r; d <= r; d += r / 3) {
            var gy = Math.round (geq_y (q, r, d)) + 0.5;
            g.strokeStyle = Math.abs (d) < 0.01 ? '#666' : '#2c2c2c';
            g.beginPath (); g.moveTo (q.x0, gy); g.lineTo (q.x0 + q.w, gy); g.stroke ();
            g.textAlign = 'right'; g.textBaseline = 'middle';
            g.fillText ('' + Math.round (d), q.x0 - 6 * SC, gy);
        }
        [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach (function (f) {
            var x = Math.round (geq_x (q, f)) + 0.5;
            g.strokeStyle = '#2c2c2c';
            g.beginPath (); g.moveTo (x, q.y0); g.lineTo (x, q.y0 + q.h); g.stroke ();
            g.textAlign = 'center'; g.textBaseline = 'top';
            g.fillText (f >= 1000 ? (f / 1000) + 'k' : '' + f, x, q.y0 + q.h + 5 * SC);
        });
        var y0 = geq_y (q, r, 0);
        g.beginPath ();
        var first = true;
        for (var px = 0; px <= q.w; px += 2) {
            var f = 20 * Math.pow (1000, px / q.w), y = geq_y (q, r, Math.max (-r, Math.min (r, geq_db (v, f))));
            if (first) { g.moveTo (q.x0 + px, y); first = false; } else g.lineTo (q.x0 + px, y);
        }
        g.strokeStyle = '#6ec8ff';
        g.lineWidth = 2.5 * SC;
        g.lineJoin = 'round';
        g.stroke ();
        g.lineTo (q.x0 + q.w, y0); g.lineTo (q.x0, y0); g.closePath ();
        g.fillStyle = 'rgba(110,200,255,0.13)';
        g.fill ();
        plot_handles (canvas, v).forEach (function (h, i) {
            var val = v[GEQ_SYM[i]] || 0;
            g.beginPath (); g.arc (h.x, h.y, 3.2 * SC, 0, 2 * Math.PI);
            g.fillStyle = '#fff'; g.fill ();
            plot_font (g, 10, '#cfeaff');
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText ((val > 0 ? '+' : '') + (Math.round (val * 10) / 10), h.x, h.y + (val >= 0 ? -11 : 12) * SC);
        });
        g.strokeStyle = '#444';
        g.lineWidth = 1;
        g.strokeRect (q.x0 + 0.5, q.y0 + 0.5, q.w - 1, q.h - 1);
    }
