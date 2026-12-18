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
