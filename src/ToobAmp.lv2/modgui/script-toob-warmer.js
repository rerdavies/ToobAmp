function (event, funcs)
{
    // Editing a value in its box: the first digit, dot or minus typed replaces the
    // old value (it is cleared first), and Esc cancels the edit and puts the
    // original value back. mod-ui makes the box editable and filters the keys;
    // these listeners run in the capture phase, ahead of its own.
    function setup_value_fields (icon)
    {
        var q = window.jQuery || window.$;
        if (!q) return;
        icon.find ('[mod-role=input-control-value]').each (function () {
            var el = this, jq = q(el);
            if (jq.attr ('data-edit') == '1') return;
            jq.attr ('data-edit', '1');
            var original = '', fresh = false;

            function select_all ()
            {
                var r = document.createRange (), s = window.getSelection ();
                r.selectNodeContents (el);
                s.removeAllRanges ();
                s.addRange (r);
            }
            var justFocused = false;

            el.addEventListener ('focus', function () {
                original = jq.text ();
                fresh = true;
                justFocused = true;
                // mod-ui rewrites the text as it takes focus, so select afterwards
                setTimeout (select_all, 0);
            }, true);
            // the click that focused the box must not collapse the selection again
            el.addEventListener ('mouseup', function (ev) {
                if (!justFocused) return;
                justFocused = false;
                ev.preventDefault ();
                select_all ();
            }, true);

            el.addEventListener ('keydown', function (ev) {
                var k = ev.keyCode;
                if (k == 27)                               // Esc: leave the original value
                {
                    ev.stopImmediatePropagation ();
                    ev.preventDefault ();
                    jq.text (original);
                    fresh = false;
                    el.blur ();
                    return;
                }
                if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                var typing = (k >= 48 && k <= 57) || (k >= 96 && k <= 105) || k == 110 || k == 190 || k == 109 || k == 189;
                if (typing && fresh)
                {
                    jq.text ('');                           // first character replaces the old value
                    var r = document.createRange (), s = window.getSelection ();
                    r.selectNodeContents (el);
                    r.collapse (false);
                    s.removeAllRanges ();
                    s.addRange (r);
                }
                if (k == 8 || k == 46 || k == 37 || k == 39 || typing) fresh = false;
            }, true);
        });
    }


    // Presets. mod-ui puts the plugin's presets in the list; it loads one when the
    // mod-role="presets" element fires "change" with the preset URI as its value, and
    // marks the current one with the class "selected" (also when it was loaded elsewhere).
    // Once a value or selection differs from what the preset set, a save symbol appears in the box.
    var OUTPUT_PORTS = ['lfo'];   // meters etc.: they move on their own
    var SETTLE_MS = 1500;     // a preset load sends a burst of changes; they don't count as edits

    function preset_state (icon)
    {
        var box = icon.find ('[mod-role=presets]');
        var st = box.data ('toob-state');
        if (!st) {
            st = { values: {}, baseline: {}, settle: 0, dirty: false, name: '' };
            box.data ('toob-state', st);
        }
        return st;
    }

    function show_preset (icon)
    {
        var st = preset_state (icon);
        icon.find ('[toob-role=preset-name]').text (st.name ? st.name : 'Presets');
        // the save symbol shows only while the settings differ from the preset
        icon.find ('[toob-role=preset-save]').toggleClass ('toob-visible', st.dirty);
    }

    // called for every value mod-ui reports (start and change events)
    function track_change (icon, key, value)
    {
        var st = preset_state (icon), now = new Date ().getTime ();
        value = String (value);
        st.values[key] = value;
        if (OUTPUT_PORTS.indexOf (key) >= 0) { return; }
        if (now < st.settle || !(key in st.baseline)) {
            // loading a preset, or the first report of this value: it is the preset's own state
            st.baseline[key] = value;
        } else if (st.baseline[key] !== value && !st.dirty) {
            st.dirty = true;
            show_preset (icon);
        }
    }

    function preset_loaded (icon, name)
    {
        var st = preset_state (icon);
        st.name = name;
        st.dirty = false;
        st.baseline = {};
        for (var k in st.values) { st.baseline[k] = st.values[k]; }
        st.settle = new Date ().getTime () + SETTLE_MS;
        show_preset (icon);
    }

    // Saves the current settings as a preset, through mod-ui's own preset service.
    // A user preset with the same name is replaced; anything else is saved as a new one.
    function save_preset (icon)
    {
        var box = icon.find ('[mod-role=presets]'), list = box.find ('[toob-role=preset-list]');
        var st = preset_state (icon);
        var instance = icon.attr ('mod-instance') || icon.closest ('[mod-instance]').attr ('mod-instance');
        if (!instance) { window.alert ('Cannot save: no plugin instance.'); return; }
        var name = window.prompt ('Save preset as:', st.name || '');
        if (name === null) { return; }
        name = String (name).replace (/^\s+|\s+$/g, '');
        if (name === '') { return; }

        var current = list.find ('.selected').first ();
        var replace = current.length > 0 && current.attr ('mod-path') && current.text () == name;

        function done (resp)
        {
            if (!resp || !resp.ok) { window.alert ('Saving the preset failed.'); return; }
            var item;
            if (replace) {
                item = current;
            } else {
                item = $('<div class="toob-preset-item" mod-role="enumeration-option"></div>').text (name);
                list.append (item);
            }
            item.attr ('mod-uri', resp.uri).attr ('mod-path', resp.bundle);
            list.find ('.selected').removeClass ('selected');
            item.addClass ('selected');
            // what is set now is what the preset holds
            st.name = name;
            st.dirty = false;
            st.baseline = {};
            for (var k in st.values) { st.baseline[k] = st.values[k]; }
            show_preset (icon);
        }
        function failed () { window.alert ('Saving the preset failed.'); }

        if (replace) {
            $.ajax ({ url: '/effect/preset/save_replace' + instance, cache: false, dataType: 'json',
                      data: { uri: current.attr ('mod-uri'), bundle: current.attr ('mod-path'), name: name },
                      success: done, error: failed });
        } else {
            $.ajax ({ url: '/effect/preset/save_new' + instance, cache: false, dataType: 'json',
                      data: { name: name }, success: done, error: failed });
        }
    }

    function setup_presets (icon)
    {
        var box   = icon.find ('[mod-role=presets]');
        var name  = box.find ('[toob-role=preset-name]');
        var list  = box.find ('[toob-role=preset-list]');
        if (box.length == 0) { return; }
        if (box.data ('toob-ready')) { return; }
        box.data ('toob-ready', true);
        preset_state (icon);

        // mod-ui does not always report a change made by hand, so the visible values are
        // compared from the press to the release; the symbol shows only if one differs.
        var before = null;
        var CONTROLS = '[mod-role=input-control-port], [mod-role=input-control-value], [mod-role=input-parameter-value], [mod-role=enumeration-option], .toob-sw, .toob-knob, .toob-plot-live';
        function snapshot ()
        {
            var parts = [];
            icon.find ('[mod-role=input-control-value], [mod-role=input-parameter-value], .mod-enumerated-selected').each (function () { parts.push ($(this).text ()); });
            icon.find ('[mod-role=input-control-port]').each (function () { parts.push ($(this).attr ('class') + $(this).attr ('mod-port-value')); });
            return parts.join ('|');
        }
        icon.on ('mousedown touchstart', CONTROLS, function (e) {
            before = $(e.target).closest ('[mod-role=presets], [mod-role=bypass]').length == 0 ? snapshot () : null;
        });
        $(document).on ('mouseup touchend', function () {
            if (before === null) { return; }
            var was = before;
            before = null;
            setTimeout (function () {
                var st = preset_state (icon);
                if (st.dirty || new Date ().getTime () < st.settle || snapshot () === was) { return; }
                st.dirty = true;
                show_preset (icon);
            }, 80);
        });

        function close_list () { list.removeClass ('toob-open'); }

        box.find ('[toob-role=preset-save]').on ('click', function (e) {
            e.stopPropagation ();
            close_list ();
            save_preset (icon);
        });

        name.on ('click', function (e) {
            e.stopPropagation ();
            list.toggleClass ('toob-open');
        });
        list.on ('click', '[mod-role=enumeration-option]', function (e) {
            e.stopPropagation ();
            var item = $(this);
            box[0].value = item.attr ('mod-uri');
            list.find ('.selected').removeClass ('selected');
            item.addClass ('selected');
            preset_loaded (icon, item.text ());
            box.trigger ('change');
            close_list ();
        });
        // click anywhere else closes the list
        $(document).on ('click', function (e) {
            if ($(e.target).closest (box).length == 0) { close_list (); }
        });
        // a preset that mod-ui marks as current (loaded elsewhere, or restored with the pedalboard)
        function follow ()
        {
            var sel = list.find ('.selected');
            if (sel.length > 0 && sel.first ().text () != preset_state (icon).name) {
                preset_loaded (icon, sel.first ().text ());
            }
        }
        if (window.MutationObserver) {
            list.find ('[mod-role=enumeration-option]').each (function () {
                new MutationObserver (follow).observe (this, { attributes: true, attributeFilter: ['class'] });
            });
        }
        follow ();
    }

    // ---- plot window ----------------------------------------------------------
    // The plugin's own X11 GUI draws this from a patch property that mod-ui does not
    // deliver, so it is drawn here from the control values, with the same maths.
    var PLOT = {"kind": "shape", "xLeft": -1, "xRight": 1, "yTop": 1, "yBottom": -1, "defaults": {"trim1": 0.0, "locut1": 100.0, "hicut1": 1000.0, "shape1": 0.0, "gain1": 0.3, "bias1": 0.0, "sag": 0.0, "sagd": 0.0, "master": -0.0, "sagf": 13.0}};

    function plot_values (icon)
    {
        var v = icon.data ('toobVals');
        if (!v) { v = {}; for (var k in PLOT.defaults) { v[k] = PLOT.defaults[k]; } icon.data ('toobVals', v); }
        return v;
    }

    function plot_store (icon, key, value)
    {
        if (key in PLOT.defaults) {
            plot_values (icon)[key] = parseFloat (value);
            plot_redraw (icon);
        }
    }

    // The window is drawn like the one on the TooB ML: a black window with a dark grid and a green
    // curve, the frequency scale (Hz) below it and the level scale (dB) at its right.
    var SC = 2, RIGHT = 26 * SC, BELOW = 24 * SC;     // the canvas has twice the CSS resolution

    function plot_font (g, size, color)
    {
        g.font = (size * SC) + 'px Roboto, Helvetica, Arial, sans-serif';
        g.fillStyle = color;
    }

    function plot_curve (icon, canvas, fn)
    {
        var W = canvas.width, H = canvas.height, g = canvas.getContext ('2d');
        var PW = W - RIGHT, PH = H - BELOW;
        g.clearRect (0, 0, W, H);
        g.fillStyle = '#000';
        g.fillRect (0, 0, PW, PH);
        var lnL = Math.log (PLOT.xLeft), lnR = Math.log (PLOT.xRight);
        var fx = function (f) { return (Math.log (f) - lnL) / (lnR - lnL) * PW; };
        // the level range grows (in 10 dB steps) when the curve would leave the window
        var top = PLOT.yTop, bottom = PLOT.yBottom, ds = [];
        if (fn) {
            var hi = -1000, lo = 1000;
            for (var qx = 0; qx <= PW; qx += 2) {
                var qd = fn (Math.exp (lnL + (lnR - lnL) * qx / PW));
                if (!(qd > -200)) qd = -200;
                ds.push (qd);
                if (qd > -200) { if (qd > hi) hi = qd; if (qd < lo) lo = qd; }
            }
            if (hi > -1000) {
                top = Math.min (60, Math.max (top, Math.ceil (hi / 10) * 10));
                bottom = Math.max (-90, Math.min (bottom, Math.floor (lo / 10) * 10));
            }
        }
        var span = top - bottom, step = span > 60 ? 20 : 10;
        while (span / step * 14 * SC > PH) step *= 2;
        var fy = function (db) { return (top - db) / span * PH; };
        g.lineWidth = 1;
        for (var decade = 1; decade <= 10000; decade *= 10) {
            for (var m = 1; m < 10; m++) {
                var f = decade * m;
                if (f < PLOT.xLeft || f > PLOT.xRight) continue;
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
        if (fn) {
            g.strokeStyle = '#35cc38';
            g.lineWidth = 2 * SC;
            g.lineJoin = 'round';
            g.beginPath ();
            for (var px = 0, k = 0; px <= PW; px += 2, k++) {
                var py = fy (ds[k]);
                if (py < -4) py = -4; else if (py > PH + 4) py = PH + 4;
                if (px == 0) g.moveTo (px, py); else g.lineTo (px, py);
            }
            g.stroke ();
        }
        // the window's border, over the curve
        g.strokeStyle = '#2a2a2a';
        g.lineWidth = 1;
        g.strokeRect (0.5, 0.5, PW - 1, PH - 1);
        // frequency scale
        plot_font (g, 9, '#a9a9a9');
        g.textBaseline = 'top';
        [30, 100, 300, 1000, 3000, 10000, 20000].forEach (function (f) {
            if (f < PLOT.xLeft || f > PLOT.xRight) return;
            var label = f >= 1000 ? (f / 1000) + 'k' : '' + f;
            if (f == PLOT.xLeft) { g.textAlign = 'left'; g.fillText (label, 1 * SC, PH + 3 * SC); }
            else { g.textAlign = 'center'; g.fillText (label, fx (f), PH + 3 * SC); }
        });
        plot_font (g, 9, '#7d7d7d');
        g.textAlign = 'center';
        g.fillText ('Hz', PW / 2, PH + 14 * SC);
        // level scale
        plot_font (g, 9, '#a9a9a9');
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        for (var l = Math.ceil (bottom / step) * step; l <= top; l += step) {
            var ly = Math.min (PH - 5 * SC, Math.max (5 * SC, fy (l)));
            g.fillText (l == 0 ? '0 dB' : (l > 0 ? '+' + l : '' + l), PW + 5 * SC, ly);
        }
    }

    // Dragging the handles of a window (plot_handles / plot_drag come from the window's own code)
    function plot_bind (icon, funcs)
    {
        if (typeof plot_handles != 'function') return;
        icon.find ('canvas[toob-role=response]').each (function () {
            var canvas = this, drag = null;
            function pos (e)
            {
                var r = canvas.getBoundingClientRect (), t = (e.touches && e.touches.length) ? e.touches[0] : e;
                return { x: (t.clientX - r.left) * canvas.width / r.width, y: (t.clientY - r.top) * canvas.height / r.height };
            }
            function down (e)
            {
                var p = pos (e), best = null, bd = 20 * SC;
                plot_handles (canvas, plot_values (icon)).forEach (function (h) {
                    var d = Math.sqrt ((h.x - p.x) * (h.x - p.x) + (h.y - p.y) * (h.y - p.y));
                    if (d < bd) { bd = d; best = h; }
                });
                if (!best) return;
                drag = best;
                e.preventDefault ();
                e.stopPropagation ();
            }
            function move (e)
            {
                if (!drag) return;
                var set = plot_drag (canvas, drag, pos (e), plot_values (icon));
                for (var k in set) {
                    if (funcs && funcs.set_port_value) funcs.set_port_value (k, set[k]);
                    plot_store (icon, k, set[k]);
                }
                e.preventDefault ();
            }
            function up () { drag = null; }
            canvas.addEventListener ('mousedown', down);
            canvas.addEventListener ('touchstart', down);
            document.addEventListener ('mousemove', move);
            document.addEventListener ('touchmove', move);
            document.addEventListener ('mouseup', up);
            document.addEventListener ('touchend', up);
        });
    }

    function plot_redraw (icon)
    {
        icon.find ('canvas[toob-role=response]').each (function () {
            try {
                if (typeof plot_custom == 'function') { plot_custom (this, plot_values (icon)); }
                else { plot_curve (icon, this, plot_function (plot_values (icon))); }
            } catch (e) { }
        });
        icon.find ('canvas[toob-role=tuner]').each (function () {
            try { tuner_draw (this, plot_values (icon)); } catch (e) { }
        });
    }

    // Warmer: the transfer curve of the wave shaper (GainStage.cpp, GainFn). The atan curve is
    // computed; the triode curve uses a table sampled from the plugin's own tube approximation.
    var TUBE = [-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083360,-1.083357,-1.083343,-1.083264,-1.082833,-1.080648,-1.071978,-1.050693,-1.017368,-0.976332,-0.930713,-0.882241,-0.831881,-0.780200,-0.727555,-0.674179,-0.620233,-0.565831,-0.511058,-0.456026,-0.402151,-0.362430,-0.343451,-0.333020,-0.326015,-0.320755,-0.316535,-0.313001,-0.309951,-0.307262,-0.304851,-0.302661,-0.300651,-0.298790,-0.297055,-0.295427,-0.293892,-0.292438,-0.291055,-0.289735,-0.288471,-0.287259,-0.286091,-0.284966,-0.283878,-0.282825,-0.281803,-0.280811,-0.279846,-0.278907,-0.277991,-0.277096,-0.276222,-0.275367,-0.274530,-0.273710,-0.272906,-0.272116,-0.271341,-0.270580,-0.269831,-0.269094,-0.268368,-0.267654,-0.266950,-0.266255,-0.265571,-0.264895,-0.264228,-0.263569,-0.262919,-0.262276,-0.261640,-0.261011,-0.260389,-0.259774,-0.259165,-0.258562,-0.257965,-0.257373,-0.256787,-0.256206,-0.255630,-0.255060,-0.254493,-0.253932,-0.253375,-0.252822,-0.252274,-0.251730,-0.251189,-0.250653,-0.250120,-0.249591,-0.249065,-0.248543,-0.248024,-0.247508,-0.246996,-0.246487,-0.245980,-0.245477,-0.244977,-0.244479,-0.243984,-0.243492,-0.243002,-0.242515,-0.242030,-0.241548,-0.241068,-0.240591,-0.240116,-0.239643,-0.239172,-0.238703,-0.238237,-0.237772,-0.237310,-0.236849,-0.236390,-0.235934,-0.235479,-0.235026,-0.234575,-0.234125,-0.233677,-0.233231,-0.232787,-0.232344,-0.231903,-0.231463,-0.231025,-0.230589,-0.230154,-0.229720,-0.229288,-0.228858,-0.228428,-0.228000,-0.227574,-0.227149,-0.226725,-0.226302,-0.225881,-0.225461,-0.225042,-0.224625,-0.224209,-0.223793,-0.223379,-0.222967,-0.222555,-0.222144,-0.221735,-0.221327,-0.220919,-0.220513,-0.220108,-0.219704,-0.219301,-0.218899,-0.218498,-0.218098,-0.217699,-0.217300,-0.216903,-0.216507,-0.216112,-0.215717,-0.215324,-0.214931,-0.214539,-0.214149,-0.213759,-0.213370,-0.212981,-0.212594,-0.212207,-0.211822,-0.211437,-0.211052,-0.210669,-0.210287,-0.209905,-0.209524,-0.209143,-0.208764,-0.208385,-0.208007,-0.207630,-0.207253,-0.206878,-0.206502,-0.206128,-0.205754,-0.205381,-0.205009,-0.204637,-0.204266,-0.203896,-0.203526,-0.203157,-0.202789,-0.202421,-0.202054,-0.201688,-0.201322,-0.200957,-0.200592,-0.200228,-0.199865,-0.199502,-0.199140,-0.198778,-0.198418,-0.198057,-0.197697,-0.197338,-0.196978,-0.196619,-0.196259,-0.195900,-0.195540,-0.195181,-0.194821,-0.194462,-0.194102,-0.193743,-0.193383,-0.193024,-0.192664,-0.192305,-0.191945,-0.191585,-0.191226,-0.190866,-0.190507,-0.190147,-0.189788,-0.189428,-0.189069,-0.188709,-0.188350,-0.187990,-0.187631,-0.187271,-0.186912,-0.186552,-0.186193,-0.185833,-0.185474,-0.185114,-0.184755,-0.184395,-0.184036,-0.183676,-0.183316];     // -12 .. 12 in steps of 0.05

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

    if (event.type == 'start') {
        try { setup_presets (event.icon); } catch (e) { }
        try { setup_value_fields (event.icon); } catch (e) { }
        try { plot_redraw (event.icon); } catch (e) { }
        if (event.ports) {
            for (var i = 0; i < event.ports.length; i++) {
                track_change (event.icon, event.ports[i].symbol, event.ports[i].value);
                plot_store (event.icon, event.ports[i].symbol, event.ports[i].value);
            }
        }
    } else if (event.type == 'change') {
        track_change (event.icon, event.uri || event.symbol, event.value);
        plot_store (event.icon, event.symbol, event.value);
    }
}
