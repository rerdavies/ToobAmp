    // Transfer-curve window shared by the compressors, drawn like the pi-Stomp display's compressor graph.
    // The compressor's own code supplies cp_y (v, inDb) -> outDb, cp_hdl (v) -> handles in dB (the first is
    // drawn as the reticule, the others as dots) and plot_drag.
    var CP = { l: 0, r: 0, t: 0, b: 0 };

    function cp_geom (canvas)
    {
        var W = canvas.width, H = canvas.height;
        return { x0: CP.l, y0: CP.t, w: W - CP.l - CP.r, h: H - CP.t - CP.b };
    }

    function cp_px (q, db) { return q.x0 + (db + 60) / 60 * q.w; }
    function cp_py (q, db) { return q.y0 + (0 - db) / 60 * q.h; }

    function plot_handles (canvas, v)
    {
        var q = cp_geom (canvas);
        return cp_hdl (v).map (function (h) { return { k: h.k, x: cp_px (q, h.x), y: cp_py (q, h.y) }; });
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d'), q = cp_geom (canvas);
        var GRID = '#2e4036', FRAME = '#344e40', UNITY = '#4a6854', LABEL = '#96a89c';
        var CURVE = '#78f096', RET = '#ffff00';
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#000';
        g.fillRect (0, 0, W, H);
        g.lineWidth = 1;
        for (var d = -54; d < 0; d += 6) {
            g.strokeStyle = GRID;
            var gx = Math.round (cp_px (q, d)) + 0.5, gy = Math.round (cp_py (q, d)) + 0.5;
            g.beginPath (); g.moveTo (gx, q.y0); g.lineTo (gx, q.y0 + q.h); g.stroke ();
            g.beginPath (); g.moveTo (q.x0, gy); g.lineTo (q.x0 + q.w, gy); g.stroke ();
        }
        plot_font (g, 10, LABEL);
        for (d = -48; d < 0; d += 12) {
            g.textAlign = 'center'; g.textBaseline = 'bottom';
            g.fillText ('' + d, Math.round (cp_px (q, d)), q.y0 + q.h - 3 * SC);
            g.textAlign = 'left'; g.textBaseline = 'middle';
            g.fillText ('' + d, q.x0 + 3 * SC, Math.round (cp_py (q, d)));
        }
        g.strokeStyle = GRID;
        g.strokeRect (q.x0 + 0.5, q.y0 + 0.5, q.w - 1, q.h - 1);
        g.strokeStyle = FRAME;
        [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach (function (c) {
            var cx = q.x0 + c[0] * (q.w - 1) + 0.5, cy = q.y0 + c[1] * (q.h - 1) + 0.5;
            g.beginPath (); g.moveTo (cx + c[2] * 8 * SC, cy); g.lineTo (cx, cy); g.lineTo (cx, cy + c[3] * 8 * SC); g.stroke ();
        });
        // 1:1 line
        g.setLineDash ([3 * SC, 3 * SC]);
        g.strokeStyle = UNITY;
        g.beginPath (); g.moveTo (cp_px (q, -60), cp_py (q, -60)); g.lineTo (cp_px (q, 0), cp_py (q, 0)); g.stroke ();
        g.setLineDash ([]);
        // curve
        g.save ();
        g.beginPath (); g.rect (q.x0, q.y0, q.w, q.h); g.clip ();
        g.strokeStyle = CURVE;
        g.lineWidth = 1.4 * SC;
        g.lineJoin = 'round';
        g.beginPath ();
        for (var x = -60; x <= 0.001; x += 1) {
            var y = cp_y (v, x);
            if (x == -60) g.moveTo (cp_px (q, x), cp_py (q, y)); else g.lineTo (cp_px (q, x), cp_py (q, y));
        }
        g.stroke ();
        g.restore ();
        var hs = plot_handles (canvas, v), th = hs[0];
        g.strokeStyle = RET;
        g.lineWidth = 1;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach (function (c) {
            g.beginPath ();
            g.moveTo (th.x + c[0] * 3 * SC, th.y + c[1] * 3 * SC);
            g.lineTo (th.x + c[0] * 8 * SC, th.y + c[1] * 8 * SC);
            g.stroke ();
        });
        g.lineWidth = 1.5 * SC;
        g.beginPath (); g.arc (th.x, th.y, 6 * SC, 0, 2 * Math.PI); g.stroke ();
        hs.slice (1).forEach (function (h) {
            g.beginPath (); g.arc (h.x, h.y, 4 * SC, 0, 2 * Math.PI);
            g.fillStyle = CURVE; g.fill ();
            g.lineWidth = 1.5 * SC; g.strokeStyle = '#fff'; g.stroke ();
        });
    }
