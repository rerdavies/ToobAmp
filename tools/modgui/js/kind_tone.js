    // Tone: one shelving filter, a low shelf cut for tone < 0, a high shelf boost for tone > 0 (ToobTone.cpp).
    function plot_function (v)
    {
        var shelf = null, gain_db = 0;
        if (v.tone < 0) {
            var db = v.tone * 20;
            if (db != 0) shelf = low_shelf (-db, v.lowFc);
            gain_db = -db * (v.lowBoost / 20);
        } else {
            var db2 = v.tone * 15;
            if (db2 != 0) shelf = high_shelf (db2, v.highFc);
            gain_db = db2 * (v.highBoost / 15);
        }
        return function (f) {
            var r = shelf ? z_response (shelf, f) : 1;
            return 20 * Math.log (r) / Math.LN10 + gain_db;
        };
    }
