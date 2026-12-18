    // Digital compressor: the static transfer curve (DigitalCompressorDSP.hpp, hard knee; the plot leaves out the
    // makeup, Trim, Volume and Dry/Wet). The reticule sets the threshold, the dot the ratio.
    function cp_xr (T) { return T + (0 - T) * 0.6; }

    function cp_y (v, x)
    {
        var T = v.threshold;
        return Math.max (-60, x <= T ? x : T + (x - T) / Math.max (1, v.ratio));
    }

    function cp_hdl (v)
    {
        var xr = cp_xr (v.threshold);
        return [{ k: 'threshold', x: v.threshold, y: v.threshold },
                { k: 'ratio', x: xr, y: cp_y (v, xr) }];
    }

    function plot_drag (canvas, h, p, v)
    {
        var q = cp_geom (canvas), res = {};
        if (h.k == 'threshold') {
            var T = (p.x - q.x0) / q.w * 60 - 60;
            res.threshold = Math.round (Math.max (-60, Math.min (0, T)) * 10) / 10;
        } else {
            var T2 = v.threshold, xr = cp_xr (T2), y = -(p.y - q.y0) / q.h * 60;
            var R = (xr - T2 < 0.5 || y >= xr) ? 1 : (xr - T2) / Math.max (y - T2, 0.01);
            res.ratio = Math.round (Math.max (1, Math.min (20, R)) * 100) / 100;
        }
        return res;
    }

