    // OTA compressor (an MXR Dyna Comp model, DynaCompDSP.hpp). It has no threshold or ratio: the curve is the
    // steady output level of a 1 kHz sine against its input level (after Trim, before Output and Dry/Wet), found
    // from the envelope equations of the DSP. Sensitivity sets the gain, Release how hard the envelope pulls it
    // down. The reticule, at -45 dB in, sets Sensitivity.
    var OTA_DB = [5, 10, 20, 25, 32];
    var OTA_PRE = 0.7 / 0.25;                   // kThreshold / kCalibrationInputPeak: input peak to OTA input at unity
    var OTA_OFF = 1.3 / 9, OTA_SCALE = 1 / (1 - 1.3 / 9);
    var OTA_X = -45;

    function ota_maxdb (s)
    {
        var pos = Math.max (0, Math.min (1, s)) * 4, i = Math.min (Math.floor (pos), 3);
        return OTA_DB[i] + (pos - i) * (OTA_DB[i + 1] - OTA_DB[i]);
    }

    function ota_sens (db)
    {
        db = Math.max (5, Math.min (32, db));
        for (var i = 0; i < 4; i++)
            if (db <= OTA_DB[i + 1]) return (i + (db - OTA_DB[i]) / (OTA_DB[i + 1] - OTA_DB[i])) / 4;
        return 1;
    }

    function ota_peak (amp, k, c)          // OTA output peak (volts) for an input peak and capacitor state
    {
        return 2 * Math.tanh (amp * OTA_PRE * k * Math.max ((c - OTA_OFF) * OTA_SCALE, 0) / 2);
    }

    function ota_excess (amp, k, c)        // mean of the detector's excess over one cycle of the sine
    {
        var sum = 0, n = 32, g = OTA_PRE * k * Math.max ((c - OTA_OFF) * OTA_SCALE, 0);
        for (var i = 0; i < n; i++) sum += Math.max (2 * Math.tanh (amp * g * Math.sin ((i + 0.5) / n * Math.PI / 2) / 2) - 0.7, 0);
        return sum / n;
    }

    function cp_y (v, x)
    {
        var k = Math.pow (10, ota_maxdb (v.sensitivity) / 20), amp = Math.pow (10, x / 20);
        var ratio = (10 / k) * (v.release / 1000) / (0.009 * 0.7);      // attack rate over release rate
        var lo = OTA_OFF, hi = 1;
        if (ota_excess (amp, k, 1) > 0) {
            for (var i = 0; i < 24; i++) {
                var c = (lo + hi) / 2;
                if (1 - c - ratio * ota_excess (amp, k, c) > 0) lo = c; else hi = c;
            }
            hi = lo;
        }
        return Math.max (-60, 20 * Math.log10 (Math.max (ota_peak (amp, k, hi), 1e-6)));
    }

    function cp_hdl (v)
    {
        return [{ k: 'sensitivity', x: OTA_X, y: cp_y (v, OTA_X) }];
    }

    function plot_drag (canvas, h, p, v)
    {
        var q = cp_geom (canvas), y = -(p.y - q.y0) / q.h * 60;
        var db = y - OTA_X - 20 * Math.log10 (OTA_PRE);
        return { sensitivity: Math.round (ota_sens (db) * 100) / 100 };
    }

