    // Tone Stack: the frequency response of the selected model, ported from LsNumerics
    // (ToneStackFilter.cpp for Bassman / JCM800, BaxandallToneStack.cpp for Baxandall).
    var TS_FS = 48000;

    function ts_components (c1, c2, c3, r1, r2, r3, r4)
    {
        var K = {};
        K.B1_h = c1*r1; K.B1_m = c3*r3; K.B1_l = c1*r1 + c2*r2; K.B1_c = c1*r3 + c2*r3;
        K.B2_h = (c1*c2 + c1*c3)*r1*r4;
        K.B2_m2 = -(c1*c3 + c2*c3)*r3*r3;
        K.B2_m = (c1*c3)*(r1*r3 + r3*r3) + c2*c3*r3*r3;
        K.B2_l = (c1*c2)*(r1*r2 + r2*r4) + c1*c3*r2*r4;
        K.B2_ml = (c1*c3 + c2*c3)*r2*r3;
        K.B2_c = (c1*c2)*(r1*r3 + r3*r4) + (c1*c3)*r3*r4;
        K.B3_lm = (r1*r2*r3 + r2*r3*r4);
        K.B3_m2 = -(r3*r3)*(r1 + r4);
        K.B3_m = r3*r3*(r1 + r4);
        K.B3_h = r1*r3*r4;
        K.B3_mh = -r1*r3*r4;
        K.B3_lh = r1*r2*r4;
        K.B3_Scale = c1*c2*c3;
        K.A1_c = (c1*r1 + c1*r3 + c2*r3 + c3*r4) + c3*r3;
        K.A1_m = c3*r3;
        K.A1_l = c1*r2 + c2*r2;
        K.A2_m = c1*c2*r1*r3 - (c2*c3*r3*r4) + (c2*c3 + c1*c3)*r3*r3;
        K.A2_lm = (c1*c3 + c2*c3)*r2*r3;
        K.A2_m2 = -(c1*c3 + c2*c3)*r3*r3;
        K.A2_l = (c1*c2)*(r1*r2 + r2*r4) + (c1*c3 + c2*c3)*r2*r4;
        K.A2_c = c1*c2*(r1*r3 + r1*r4 + r3*r4) + c1*c3*(r1*r4 + r3*r4) + c2*c3*r3*r4;
        K.A3_lm = r2*r3*(r1 + r4);
        K.A3_m2 = -r3*r3*(r1 + r4);
        K.A3_m = r3*r3*(r1 + r4) - r1*r3*r4;
        K.A3_l = r1*r2*r4;
        K.A3_c = r1*r3*r4;
        K.A3_Scale = c1*c2*c3;
        return K;
    }
    var TS_BASSMAN = ts_components (2.5e-10, 2e-8, 2e-8, 250000, 1e6, 25000, 45000);
    var TS_JCM = ts_components (4.7e-10, 2.2e-8, 2.2e-8, 220000, 1e6, 22000, 33000);

    // |P(s)| for a polynomial with ascending real coefficients, s = j*w
    function ts_poly (c, w)
    {
        var re = 0, im = 0, pr = 1, pi = 0;
        for (var i = 0; i < c.length; i++) {
            re += c[i] * pr; im += c[i] * pi;
            var nr = -pi * w, ni = pr * w;      // multiply by j*w
            pr = nr; pi = ni;
        }
        return [re, im];
    }

    function ts_mag (b, a, f)
    {
        // the digital filter is the analog prototype with s = j*k*tan(w*T/2), prewarped at 300 Hz
        var k = 2 * Math.PI * 300 / Math.tan (Math.PI * 300 / TS_FS);
        var w = k * Math.tan (Math.PI * f / TS_FS);
        var n = ts_poly (b, w), d = ts_poly (a, w);
        return Math.sqrt ((n[0]*n[0] + n[1]*n[1]) / (d[0]*d[0] + d[1]*d[1]));
    }

    function ts_taper (value, k) { return Math.exp ((2 - 2 * value) * Math.log (k)); }

    function ts_clamp (v) { return v > 1 ? 1 : v < 0 ? 0 : v; }

    function plot_function (v)
    {
        var model = Math.round (v.ampmodel), bass = v.bass, mid = v.mid, treb = v.treble, b, a, gain = 1;
        if (model == 2) {
            gain = Math.pow (10, ((2 * mid - 1) * 15 + 17.41) / 20);
            var Pb = Math.exp (Math.log (10) * (ts_clamp (bass - mid + 0.5) - 1) * 2);
            var Pt = Math.exp (Math.log (10) * (ts_clamp (treb - mid + 0.5) - 1) * 2);
            var Pb2 = Pb*Pb, Pt2 = Pt*Pt, PbPt = Pb*Pt;
            a = [9.34E10,
                 -2.975E9*Pb2 + 3.251E9*Pb + 7.948E8*Pt + 2.934E8,
                 2.344E5 - 7.761E6*Pb2 + 1.885E7*PbPt + 8.434E6*Pb + 1.593e6*Pt - 1.403e6*Pt2 - 1.714e7*Pb2*Pt,
                 -33269*Pb*Pt2 + 5667*Pb + 37452*PbPt - 5311*Pb2 + 335.3*(Pt - Pt2) - 34433*Pb2*Pt + 30250*Pb2*Pt2 + 39.6,
                 7.381*(PbPt + Pb2*Pt2 - Pb*Pt2 - Pb2*Pt) + 0.8712*(Pb - Pb2)];
            b = [8.333E10*Pb + 1.833E9,
                 7.083E8*PbPt - 3.083E8*Pb2 + 4.794E8*Pb + 1.558E7*Pt,
                 844320*Pb - 2.808e6*Pb2*Pt + 232280*Pt + 4.464e6*PbPt - 754230*Pb2 - 1.25e6*Pb*Pt2 - 27500*Pt2 + 10010,
                 220.2*(Pb - Pb2) + 8310*PbPt - 7409*Pb2*Pt + 100.1*Pt + 2750*Pb2*Pt2 - 60.6*Pt2 - 3294.5*Pb*Pt2,
                 2.202*(PbPt - Pb2*Pt) + 1.331*(Pb2*Pt2 - Pb*Pt2)];
        } else {
            var K = model == 0 ? TS_BASSMAN : TS_JCM;
            var l = ts_taper (bass, model == 0 ? 0.3 : 0.1), m = mid, h = treb;
            b = [0,
                 K.B1_h*h + K.B1_m*m + K.B1_l*l + K.B1_c,
                 K.B2_h*h + K.B2_m2*m*m + K.B2_m*m + K.B2_l*l + K.B2_ml*m*l + K.B2_c,
                 (K.B3_lm*l*m + K.B3_m2*m*m + K.B3_m*m + K.B3_h*h + K.B3_mh*m*h + K.B3_lh*l*h) * K.B3_Scale];
            a = [1,
                 K.A1_c + K.A1_m*m + K.A1_l*l,
                 K.A2_m*m + K.A2_lm*l*m + K.A2_m2*m*m + K.A2_l*l + K.A2_c,
                 (K.A3_lm*l*m + K.A3_m2*m*m + K.A3_m*m + K.A3_l*l + K.A3_c) * K.A3_Scale];
        }
        return function (f) { return 20 * Math.log10 (gain * ts_mag (b, a, f)); };
    }
