    // ---- frequency response, ported from the plugin's C++ (Filters/*.cpp, ParametricEq.hpp) ----
    var SAMPLE_RATE = 48000;

    function bilinear(freq, b, a) {
        var w0 = freq * 2 * Math.PI, T = 1 / SAMPLE_RATE;
        var k = 1 / Math.tan(w0 * T * 0.5), k2 = k * k;
        var b0 = b[0] - b[1] * k + b[2] * k2, b1 = 2 * b[0] - 2 * b[2] * k2, b2 = b[0] + b[1] * k + b[2] * k2;
        var a0 = a[0] - a[1] * k + a[2] * k2, a1 = 2 * a[0] - 2 * a[2] * k2, a2 = a[0] + a[1] * k + a[2] * k2;
        var s = 1 / a2;
        return { a: [a2 * s, a1 * s, a0 * s], b: [b2 * s, b1 * s, b0 * s] };
    }

    function z_response(c, f) {
        var w = f / SAMPLE_RATE * 2 * Math.PI;
        var c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
        var nr = c.b[0] + c.b[1] * c1 + c.b[2] * c2, ni = c.b[1] * s1 + c.b[2] * s2;
        var dr = c.a[0] + c.a[1] * c1 + c.a[2] * c2, di = c.a[1] * s1 + c.a[2] * s2;
        return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
    }

    var LP_B = [0.8291449788086549, 0, 0], LP_A = [0.8484582463996709, 1.156251050939778, 1];

    function lowpass(fc) { return bilinear(fc, LP_B, LP_A); }
    function highpass(fc) {      // prototype with numerator and denominator reversed
        return bilinear(fc, [LP_B[2], LP_B[1], LP_B[0]], [LP_A[2], LP_A[1], LP_A[0]]);
    }

    function db_to_a(db) { return Math.pow(10, db / 40); }   // Db2Af(db/2)

    function high_shelf(db, fc) {
        var Q = 0.7, A = db_to_a(db), inv = 1 / (Math.sqrt(A) * Q);
        return bilinear(fc, [1, A * inv, A], [1, inv, 1 / A]);
    }

    function low_shelf(db, fc) {
        var Q = 0.7, A = db_to_a(db), s = Math.sqrt(A) / Q;
        return bilinear(fc, [A * A, A * s, A], [1, s, A]);
    }

    function bell(freq, gain_db, Q) {
        var omega = 2 * Math.PI * freq / SAMPLE_RATE, sn = Math.sin(omega), cs = Math.cos(omega);
        var A = Math.pow(10, gain_db / 40), alpha = sn / (2 * Q);
        var b0 = 1 + alpha * A, b1 = -2 * cs, b2 = 1 - alpha * A;
        var a0 = 1 + alpha / A, a1 = -2 * cs, a2 = 1 - alpha / A;
        return { b: [b0 / a0, b1 / a0, b2 / a0], a: [1, a1 / a0, a2 / a0] };
    }

    // The bell filter evaluates z^-1 rather than z; magnitude is identical.
    function bell_response(c, f) {
        var w = f / SAMPLE_RATE * 2 * Math.PI;
        var c1 = Math.cos(w), s1 = -Math.sin(w), c2 = Math.cos(2 * w), s2 = -Math.sin(2 * w);
        var nr = c.b[0] + c.b[1] * c1 + c.b[2] * c2, ni = c.b[1] * s1 + c.b[2] * s2;
        var dr = 1 + c.a[1] * c1 + c.a[2] * c2, di = c.a[1] * s1 + c.a[2] * s2;
        return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
    }
