    // Tuner window, six displays: a needle and five strobes. FREQ is the detected note as a
    // (fractional) MIDI note number, -1 when nothing is heard. A strobe's stripes drift with the
    // error in cents and stand still when the note is in tune.
    var TUNER_MODES = ['Needle', '2 Bands', 'Wide', 'Octaves', 'Chevrons', 'Ring'];
    var TUNER_DRIFT = 6000;          // stripe speed in canvas pixels per second and semitone of error

    function tuner_mode (canvas)
    {
        var m = parseInt (canvas.getAttribute ('data-mode'), 10);
        return (m >= 0 && m < TUNER_MODES.length) ? m : 0;
    }

    function tuner_color (offset)
    {
        var a = Math.abs (offset);
        return a < 0.03 ? '#2ee35a' : a < 0.15 ? '#d9c52e' : '#d9482e';
    }

    function tuner_stripes (g, x, y, w, h, period, phase, color, duty)
    {
        g.save ();
        g.beginPath (); g.rect (x, y, w, h); g.clip ();
        g.fillStyle = color;
        var s = ((phase % period) + period) % period;
        for (var X = x - period + s; X < x + w; X += period) g.fillRect (X, y, period * duty, h);
        g.restore ();
    }

    function tuner_backdrop (g, W, H)
    {
        var bg = g.createLinearGradient (0, 0, 0, H);
        bg.addColorStop (0, '#151515'); bg.addColorStop (0.10, '#303030'); bg.addColorStop (1, '#323232');
        g.fillStyle = bg;
        g.fillRect (0, 0, W, H);
        var left = g.createLinearGradient (0, 0, W * 0.05, 0);
        left.addColorStop (0, 'rgba(0,0,0,0.55)'); left.addColorStop (1, 'rgba(0,0,0,0)');
        g.fillStyle = left;
        g.fillRect (0, 0, W * 0.05, H);
    }

    function tuner_label (g, W, H, nearest, offset)
    {
        var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        g.fillStyle = 'rgba(170,170,170,0.55)';
        g.font = 'bold ' + Math.round (H * 0.30) + 'px Roboto, Helvetica, Arial, sans-serif';
        g.textBaseline = 'alphabetic';
        var name = names[nearest % 12] + (Math.floor (nearest / 12) - 1);
        var s = (offset < 0 ? '-' : '+') + Math.abs (offset).toFixed (2).replace (/^0/, '');
        g.textAlign = 'right'; g.fillText (name, W / 2 - W * 0.02, H * 0.93);
        g.textAlign = 'left';  g.fillText (s, W / 2 + W * 0.02, H * 0.93);
    }

    function tuner_strobe (canvas, mode, have, offset)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var k = H / 392, ph = canvas.toobPhase || 0, X = 24 * k, BW = W - 2 * X;
        var color = have ? tuner_color (offset) : '#4a4a4a';
        var ref = '#6f6f6f';
        if (mode == 1) {
            tuner_stripes (g, X, 30 * k, BW, 70 * k, 36 * k, 0, ref, 0.5);
            tuner_stripes (g, X, 106 * k, BW, 70 * k, 36 * k, ph, color, 0.5);
        } else if (mode == 2) {
            tuner_stripes (g, X, 24 * k, BW, 122 * k, 28 * k, ph, color, 0.5);
        } else if (mode == 3) {
            for (var b = 0, f = 1; b < 3; b++, f *= 2)
                tuner_stripes (g, X, (24 + b * 46) * k, BW, 38 * k, 72 * k / f, ph * f, color, 0.5);
        } else if (mode == 4) {
            var dir = offset > 0.005 ? 1 : offset < -0.005 ? -1 : 0, P = 60 * k, top = 24 * k, hh = 122 * k;
            var shift = (have && Math.abs (offset) > 0.03) ? ph : 0, s = ((shift % P) + P) % P;
            g.save ();
            g.beginPath (); g.rect (X, top, BW, hh); g.clip ();
            g.fillStyle = color;
            for (var x = X - P + s; x < X + BW; x += P) {
                if (!have || dir == 0) { g.fillRect (x + 20 * k, top + 36 * k, 14 * k, hh - 72 * k); continue; }
                var a = x, c = x + 34 * k, t = 14 * k;
                g.beginPath ();
                g.moveTo (dir > 0 ? a : c, top); g.lineTo (dir > 0 ? c : a, top + hh / 2); g.lineTo (dir > 0 ? a : c, top + hh);
                g.lineTo (dir > 0 ? a + t : c - t, top + hh); g.lineTo (dir > 0 ? c + t : a - t, top + hh / 2);
                g.lineTo (dir > 0 ? a + t : c - t, top); g.closePath (); g.fill ();
            }
            g.restore ();
        } else {
            var cx = W / 2, cy = H * 0.33, R = H * 0.22, N = 24;
            g.fillStyle = '#262626';
            g.beginPath (); g.arc (cx, cy, R + 14 * k, 0, 7); g.fill ();
            for (var j = 0; j < N; j++) {
                var a0 = j / N * 6.2832 + ph * 0.004 * k * 2, a1 = a0 + 3.1416 / N;
                g.fillStyle = color;
                g.beginPath (); g.arc (cx, cy, R + 12 * k, a0, a1); g.arc (cx, cy, R - 12 * k, a1, a0, true); g.closePath (); g.fill ();
            }
            g.fillStyle = '#262626';
            g.beginPath (); g.arc (cx, cy, R - 14 * k, 0, 7); g.fill ();
        }
    }

    function tuner_draw (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        tuner_backdrop (g, W, H);
        var note = v.FREQ;
        var have = note >= 0;
        var nearest = have ? Math.round (note) : 0;
        var offset = have ? note - nearest : 0;           // semitones, -0.5 .. +0.5
        var mode = tuner_mode (canvas);
        if (mode > 0) {
            tuner_strobe (canvas, mode, have, offset);
            if (have) tuner_label (g, W, H, nearest, offset);
            return;
        }
        var cx = W / 2, cy = H * 1.45, Rx = W * 0.92 / 2 / Math.sin (0.55), Ry = H * 1.3, AMAX = 0.55;
        var pt = function (a, k) { return [cx + Math.sin (a) * Rx * k, cy - Math.cos (a) * Ry * k]; };
        // ticks: 11 of them, -50 .. +50 cents
        for (var i = -5; i <= 5; i++) {
            var a = i / 5 * AMAX, p0 = pt (a, i == 0 ? 0.80 : 0.88), p1 = pt (a, 0.97);
            g.strokeStyle = i == 0 ? '#9a9a9a' : '#6f6f6f';
            g.lineWidth = i == 0 ? 5 : 3;
            g.beginPath (); g.moveTo (p0[0], p0[1]); g.lineTo (p1[0], p1[1]); g.stroke ();
        }
        if (have) tuner_label (g, W, H, nearest, offset);
        // needle: green tapered pointer, hard left when there is no note
        var ang = have ? Math.max (-AMAX * 1.1, Math.min (AMAX * 1.1, offset * 2 * AMAX)) : -AMAX * 1.12;
        var n0 = pt (ang, 0.55), n1 = pt (ang, 1.03);
        var dx = n1[0] - n0[0], dy = n1[1] - n0[1], len = Math.sqrt (dx * dx + dy * dy);
        var nx = -dy / len, ny = dx / len, w0 = 11, w1 = 2.5;
        g.fillStyle = '#2ee35a';
        g.beginPath ();
        g.moveTo (n0[0] + nx * w0, n0[1] + ny * w0); g.lineTo (n1[0] + nx * w1, n1[1] + ny * w1);
        g.lineTo (n1[0] - nx * w1, n1[1] - ny * w1); g.lineTo (n0[0] - nx * w0, n0[1] - ny * w0);
        g.closePath ();
        g.fill ();
        g.strokeStyle = 'rgba(0,0,0,0.45)';
        g.lineWidth = 2;
        g.stroke ();
    }

    // Keeps the strobes moving: the stripes advance with the error between FREQ updates.
    function tuner_animate (icon)
    {
        icon.find ('canvas[toob-role=tuner]').each (function () {
            var canvas = this;
            if (canvas.toobAnim) return;
            canvas.toobAnim = true;
            var last = null;
            function frame (ts)
            {
                if (!document.body.contains (canvas)) { canvas.toobAnim = false; return; }
                requestAnimationFrame (frame);
                if (last !== null && ts - last < 33) return;
                var dt = last === null ? 0 : (ts - last) / 1000;
                last = ts;
                if (tuner_mode (canvas) == 0) return;
                var v = plot_values (icon);
                if (v.FREQ >= 0) canvas.toobPhase = (canvas.toobPhase || 0) + (v.FREQ - Math.round (v.FREQ)) * TUNER_DRIFT * dt;
                try { tuner_draw (canvas, v); } catch (e) { }
            }
            requestAnimationFrame (frame);
        });
    }

    // The DISPLAY selector. The choice is kept in the browser.
    function tuner_setup (icon)
    {
        var canvas = icon.find ('canvas[toob-role=tuner]')[0];
        if (!canvas || icon.data ('toobDisplayBound')) return;
        icon.data ('toobDisplayBound', true);
        var mode = 0;
        try { mode = parseInt (window.localStorage.getItem ('toobTunerDisplay'), 10) || 0; } catch (e) { }
        function show (m)
        {
            m = ((m % TUNER_MODES.length) + TUNER_MODES.length) % TUNER_MODES.length;
            canvas.setAttribute ('data-mode', m);
            icon.find ('[toob-role=display-name]').text (TUNER_MODES[m]);
            try { window.localStorage.setItem ('toobTunerDisplay', m); } catch (e) { }
            try { tuner_draw (canvas, plot_values (icon)); } catch (e) { }
        }
        function step (d) { return function (ev) { ev.preventDefault (); ev.stopPropagation (); show (tuner_mode (canvas) + d); }; }
        icon.find ('[toob-role=display-prev]').on ('click', step (-1));
        icon.find ('[toob-role=display-next]').on ('click', step (1));
        icon.find ('[toob-role=display-name]').on ('click', step (1));
        icon.find ('.toob-disp').on ('mousedown touchstart', function (ev) { ev.stopPropagation (); });
        show (mode);
        tuner_animate (icon);
    }
