    // Tuner window: needle, ticks, note name and offset. FREQ is the detected note as a
    // (fractional) MIDI note number, -1 when nothing is heard.
    function tuner_draw (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var bg = g.createLinearGradient (0, 0, 0, H);
        bg.addColorStop (0, '#151515'); bg.addColorStop (0.10, '#303030'); bg.addColorStop (1, '#323232');
        g.fillStyle = bg;
        g.fillRect (0, 0, W, H);
        var left = g.createLinearGradient (0, 0, W * 0.05, 0);
        left.addColorStop (0, 'rgba(0,0,0,0.55)'); left.addColorStop (1, 'rgba(0,0,0,0)');
        g.fillStyle = left;
        g.fillRect (0, 0, W * 0.05, H);

        var note = v.FREQ;
        var have = note >= 0;
        var nearest = have ? Math.round (note) : 0;
        var offset = have ? note - nearest : 0;           // semitones, -0.5 .. +0.5
        var cx = W / 2, cy = H * 1.45, Rx = W * 0.92 / 2 / Math.sin (0.55), Ry = H * 1.3, AMAX = 0.55;
        var pt = function (a, k) { return [cx + Math.sin (a) * Rx * k, cy - Math.cos (a) * Ry * k]; };
        // ticks: 11 of them, -50 .. +50 cents
        for (var i = -5; i <= 5; i++) {
            var a = i / 5 * AMAX, p0 = pt (a, i == 0 ? 0.80 : 0.88), p1 = pt (a, 0.97);
            g.strokeStyle = i == 0 ? '#9a9a9a' : '#6f6f6f';
            g.lineWidth = i == 0 ? 5 : 3;
            g.beginPath (); g.moveTo (p0[0], p0[1]); g.lineTo (p1[0], p1[1]); g.stroke ();
        }
        // note name and offset, drawn big and soft behind the needle
        var names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        g.fillStyle = 'rgba(170,170,170,0.55)';
        g.font = 'bold ' + Math.round (H * 0.30) + 'px Roboto, Helvetica, Arial, sans-serif';
        g.textBaseline = 'alphabetic';
        if (have) {
            var name = names[nearest % 12] + (Math.floor (nearest / 12) - 1);
            var s = (offset < 0 ? '-' : '+') + Math.abs (offset).toFixed (2).replace (/^0/, '');
            g.textAlign = 'right'; g.fillText (name, cx - W * 0.02, H * 0.93);
            g.textAlign = 'left';  g.fillText (s, cx + W * 0.02, H * 0.93);
        }
        // needle: dark red, hard left when there is no note
        var ang = have ? Math.max (-AMAX * 1.1, Math.min (AMAX * 1.1, offset * 2 * AMAX)) : -AMAX * 1.12;
        var n0 = pt (ang, 0.55), n1 = pt (ang, 1.03);
        g.strokeStyle = '#8c0000';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath (); g.moveTo (n0[0], n0[1]); g.lineTo (n1[0], n1[1]); g.stroke ();
    }
