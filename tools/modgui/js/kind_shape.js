    // Warmer: the transfer curve of the wave shaper (GainStage.cpp, GainFn). The atan curve is
    // computed; the triode curve uses a table sampled from the plugin's own tube approximation.
    var TUBE = @@TUBE@@;     // -12 .. 12 in steps of 0.05

    function tube_fn (x)
    {
        var p = (x + 12) / 0.05;
        if (p <= 0) return TUBE[0];
        if (p >= TUBE.length - 1) return TUBE[TUBE.length - 1];
        var i = Math.floor (p), f = p - i;
        return TUBE[i] + (TUBE[i + 1] - TUBE[i]) * f;
    }

    function shape_gain (v, x)
    {
        var tube = Math.round (v.shape1) == 1;
        var db = tube ? -20 + v.gain1 * 40 : -20 + v.gain1 * 70;
        var g = Math.max (1e-7, Math.pow (10, db / 20)), fn = tube ? tube_fn : Math.atan;
        var zero = fn (-v.bias1), hi = fn (g - v.bias1) - zero, lo = fn (-g - v.bias1) - zero;
        var scale = 1 / Math.max (hi, -lo);
        return (fn (x * g - v.bias1) - zero) * scale;
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        g.fillStyle = '#000';
        g.fillRect (0, 0, W, H);
        g.lineWidth = 1;
        for (var i = 1; i < 8; i++) {
            g.strokeStyle = i == 4 ? '#3d3d3d' : '#232323';
            var x = Math.round (W * i / 8) + 0.5, y = Math.round (H * i / 8) + 0.5;
            g.beginPath (); g.moveTo (x, 0); g.lineTo (x, H); g.stroke ();
            g.beginPath (); g.moveTo (0, y); g.lineTo (W, y); g.stroke ();
        }
        g.strokeStyle = '#35cc38';
        g.lineWidth = 4;
        g.lineJoin = 'round';
        g.beginPath ();
        for (var k = 0; k <= 100; k++) {
            var xin = -1 + k / 50, yv = shape_gain (v, xin);
            var px = W * k / 100, py = H * (1 - (yv + 1) / 2);
            if (k == 0) g.moveTo (px, py); else g.lineTo (px, py);
        }
        g.stroke ();
        g.strokeStyle = '#2a2a2a';
        g.strokeRect (0.5, 0.5, W - 1, H - 1);
    }
