    // 3 Band EQ: a low shelf, a peaking filter and a high shelf (NamTonestack/ToneStack.cpp).
    function rbj (type, fc, q, gain_db)
    {
        var a = Math.pow (10, gain_db / 40), w0 = 2 * Math.PI * fc / SAMPLE_RATE;
        var alpha = Math.sin (w0) / (2 * q), cw = Math.cos (w0), ap = a + 1, am = a - 1, ra2 = 2 * Math.sqrt (a) * alpha;
        if (type == 'low') {
            return { b: [a * (ap - am * cw + ra2), 2 * a * (am - ap * cw), a * (ap - am * cw - ra2)],
                     a: [ap + am * cw + ra2, -2 * (am + ap * cw), ap + am * cw - ra2] };
        }
        if (type == 'high') {
            return { b: [a * (ap + am * cw + ra2), -2 * a * (am + ap * cw), a * (ap + am * cw - ra2)],
                     a: [ap - am * cw + ra2, 2 * (am - ap * cw), ap - am * cw - ra2] };
        }
        return { b: [1 + alpha * a, -2 * cw, 1 - alpha * a], a: [1 + alpha / a, -2 * cw, 1 - alpha / a] };
    }

    function plot_function (v)
    {
        var mid_db = 3 * (v.mid - 5);
        var bs = rbj ('low', 150, 0.707, 4 * (v.bass - 5));
        var md = rbj ('peak', 425, mid_db < 0 ? 1.5 : 0.7, mid_db);
        var tr = rbj ('high', 1800, 0.707, 2 * (v.treble - 5));
        return function (f) {
            return 20 * Math.log (z_response (bs, f) * z_response (md, f) * z_response (tr, f)) / Math.LN10;
        };
    }
