    // Spectrum Analyzer window. The plugin sends the trace as a list of 400 plot heights
    // (0 = top of the window, 1000 = bottom): 200 points of the live trace, then 200 of the hold line,
    // spread evenly over the log frequency range Min F .. Max F.
    var SPECTRUM_VALUES = 'http://two-play.com/plugins/toob#spectrumValues';
    var SPECTRUM_ENABLE = 'http://two-play.com/plugins/toob#spectrumTextEnable';

    function spectrum_values (icon, value)
    {
        icon.find ('canvas[toob-role=response]').each (function () { this.toobTrace = value; });
        plot_redraw (icon);
    }

    // Asks the plugin to run the analysis and send the trace.
    function spectrum_start (icon, funcs)
    {
        if (icon.data ('toobSpectrumOn')) return;
        icon.data ('toobSpectrumOn', true);
        icon.find ('canvas[toob-role=response]').each (function () { this.toobSince = new Date ().getTime (); });
        var can = !!(funcs && funcs.patch_set);
        icon.find ('canvas[toob-role=response]').each (function () { this.toobSent = can; });
        if (can) funcs.patch_set (SPECTRUM_ENABLE, 'b', true);
        setTimeout (function () { plot_redraw (icon); }, 3000);
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var PW = W - RIGHT, PH = H - BELOW;
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#000';
        g.fillRect (0, 0, PW, PH);
        var xl = Math.max (1, v.minF), xr = Math.max (xl * 1.01, v.maxF);
        var lnL = Math.log (xl), lnR = Math.log (xr);
        var fx = function (f) { return (Math.log (f) - lnL) / (lnR - lnL) * PW; };
        var top = -v.level, bottom = top - v.scale, span = v.scale;
        var step = span > 60 ? 20 : 10;
        while (span / step * 14 * SC > PH) step *= 2;
        var fy = function (db) { return (top - db) / span * PH; };
        g.lineWidth = 1;
        for (var decade = 1; decade <= 10000; decade *= 10) {
            for (var m = 1; m < 10; m++) {
                var f = decade * m;
                if (f < xl || f > xr) continue;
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
        var t = canvas.toobTrace;
        if (t && t.length >= 400) {
            var n = 200, py = function (h) { return Math.max (-4, Math.min (PH + 4, h / 1000 * PH)); };
            // hold line first (thin, light), then the trace
            g.lineJoin = 'round';
            g.strokeStyle = '#9fe6a1';
            g.lineWidth = 1 * SC;
            g.beginPath ();
            for (var i = 0; i < n; i++) {
                var hx = (i + 0.5) / n * PW;
                if (i == 0) g.moveTo (hx, py (t[n + i])); else g.lineTo (hx, py (t[n + i]));
            }
            g.stroke ();
            g.strokeStyle = '#35cc38';
            g.lineWidth = 2 * SC;
            g.fillStyle = 'rgba(53,204,56,0.18)';
            g.beginPath ();
            g.moveTo (0, PH);
            for (var j = 0; j < n; j++) g.lineTo ((j + 0.5) / n * PW, py (t[j]));
            g.lineTo (PW, PH);
            g.fill ();
            g.beginPath ();
            for (var k = 0; k < n; k++) {
                var kx = (k + 0.5) / n * PW;
                if (k == 0) g.moveTo (kx, py (t[k])); else g.lineTo (kx, py (t[k]));
            }
            g.stroke ();
        }
        else if (canvas.toobSince && new Date ().getTime () - canvas.toobSince > 2500) {
            // nothing has arrived: say so, so a missing plugin update is easy to spot
            plot_font (g, 11, '#7d7d7d');
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText ('No data from the plugin (switch sent: ' + (canvas.toobSent ? 'yes' : 'no, mod-ui cannot') + ')', PW / 2, PH / 2);
        }
        g.strokeStyle = '#2a2a2a';
        g.lineWidth = 1;
        g.strokeRect (0.5, 0.5, PW - 1, PH - 1);
        // frequency scale: the usual 1-2-5 steps that fall inside the range
        plot_font (g, 9, '#a9a9a9');
        g.textBaseline = 'top';
        var shown = 0;
        [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach (function (f) {
            if (f < xl * 1.15 || f > xr * 0.9) return;
            var label = f >= 1000 ? (f / 1000) + 'k' : '' + f;
            g.textAlign = 'center';
            g.fillText (label, fx (f), PH + 3 * SC);
            shown++;
        });
        plot_font (g, 9, '#7d7d7d');
        g.textAlign = 'center';
        g.fillText ('Hz', PW / 2, PH + 14 * SC);
        plot_font (g, 9, '#a9a9a9');
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        for (var l = Math.ceil (bottom / step) * step; l <= top; l += step) {
            var ly = Math.min (PH - 5 * SC, Math.max (5 * SC, fy (l)));
            g.fillText (l == 0 ? '0 dB' : (l > 0 ? '+' + l : '' + l), PW + 5 * SC, ly);
        }
    }
