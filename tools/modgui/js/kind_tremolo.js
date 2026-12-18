    // Tremolo: the shape of the LFO, as the plugin sends it (ToobTremolo.cpp, ShapeMap).
    function lfo_map (shape, value)
    {
        var scale = Math.pow (10, (-50 + shape * 70) / 20) * 2 * Math.PI;
        var cX = -scale / 2, mX = 3 * scale / 2;
        var y0 = Math.atan (cX), y1 = Math.atan (mX + cX);
        var mY = 1 / (y1 - y0), cY = 1 - mY * y1;
        return cY + mY * Math.atan (cX + value * mX);
    }

    function plot_custom (canvas, v)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        g.fillStyle = '#000';
        g.fillRect (0, 0, W, H);
        var top = 1.1, bottom = -0.1;
        var fy = function (y) { return (top - y) / (top - bottom) * H; };
        g.lineWidth = 1;
        for (var i = 1; i < 6; i++) {
            var x = Math.round (W * i / 6) + 0.5;
            g.strokeStyle = '#232323';
            g.beginPath (); g.moveTo (x, 0); g.lineTo (x, H); g.stroke ();
        }
        [0, 1].forEach (function (y) {
            g.strokeStyle = '#3d3d3d';
            g.beginPath (); g.moveTo (0, Math.round (fy (y)) + 0.5); g.lineTo (W, Math.round (fy (y)) + 0.5); g.stroke ();
        });
        g.strokeStyle = '#35cc38';
        g.lineWidth = 4;
        g.lineJoin = 'round';
        g.beginPath ();
        var N = 60, x0 = -Math.PI / 2, dx = 3 * Math.PI / N;
        for (var k = 0; k < N; k++) {
            var lfo = 0.5 + 0.5 * Math.sin (x0 + dx * k);
            var px = W * k / (N - 1), py = fy (lfo_map (v.shape, lfo));
            if (k == 0) g.moveTo (px, py); else g.lineTo (px, py);
        }
        g.stroke ();
    }
