    // Parametric EQ: lo cut, hi cut, low shelf, two bells, high shelf (ToobParametricEq.cpp).
    function plot_function (v)
    {
        var lc = v.loCut > PLOT.loCutOff ? highpass (v.loCut) : null;
        var hc = v.hiCut < PLOT.hiCutOff ? lowpass (v.hiCut * 1000) : null;
        var ls = v.lfLevel != 0 ? low_shelf (v.lfLevel, v.lfC) : null;
        var hs = v.hfLevel != 0 ? high_shelf (v.hfLevel, v.hfC * 1000) : null;
        var lm = bell (v.lmfC, v.lmfLevel, v.lmfQ);
        var hm = bell (v.hmfC * 1000, v.hmfLevel, v.hmfQ);
        return function (f) {
            var r = bell_response (lm, f) * bell_response (hm, f);
            if (lc) r *= z_response (lc, f);
            if (hc) r *= z_response (hc, f);
            if (ls) r *= z_response (ls, f);
            if (hs) r *= z_response (hs, f);
            return 20 * Math.log (r) / Math.LN10;
        };
    }
