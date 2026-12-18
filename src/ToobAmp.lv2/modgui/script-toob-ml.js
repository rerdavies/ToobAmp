function (event, funcs)
{
    // The model file property. mod-ui numbers effect.parameters over every patch
    // property the plugin has, so the template's parameters.0 slot is only correct
    // while modelFile is the plugin's single property: check it rather than trust it.
    var MODEL_URI = 'http://two-play.com/plugins/toob-ml#modelFile';

    function check_model_slot (icon)
    {
        var q = window.jQuery || window.$;
        if (!q) return;
        icon.find ('.toob-model-slot').each (function () {
            var g = q(this);
            var uri = g.find ('.mod-enumerated').attr ('mod-parameter-uri') || '';
            if (uri !== MODEL_URI) {
                g.hide ();     // some other property landed in this slot
            }
        });
    }

    // trimOut is the plugin's input level, in dB over [-35 .. +10].
    function set_meter (icon, db)
    {
        var MIN = -35.0, MAX = 10.0;
        var v = (db - MIN) / (MAX - MIN);
        if (!(v >= 0)) v = 0;
        if (v > 1) v = 1;
        icon.find ('.toob-vu-bar').css ('height', (v * 100).toFixed (1) + '%');
    }

    // The model decides whether its gain input exists; the native UI hides the
    // knob when it does not, so do the same here.
    function set_gain_enable (icon, value)
    {
        if (value) {
            icon.find ('.toob-gain').removeClass ('toob-hidden');
        } else {
            icon.find ('.toob-gain').addClass ('toob-hidden');
        }
    }

    // Frequency response of the plugin's Baxandall/James tone stack in dB: the same
    // analog prototype, taper, mid gain and warped bilinear mapping as the DSP.
    var TOOB_FS = 48000, TOOB_FC = 300;
    function toob_response_db (f, bass, mid, treble)
    {
        function clamp (v) { return v > 1 ? 1 : (v < 0 ? 0 : v); }
        function taper (v) { return Math.exp (Math.LN10 * (v - 1) * 2); }
        var Pb = taper (clamp (bass - mid + 0.5)), Pt = taper (clamp (treble - mid + 0.5));
        var Pb2 = Pb * Pb, Pt2 = Pt * Pt, PbPt = Pb * Pt;
        var a = [
            9.34E10,
            -2.975E9 * Pb2 + 3.251E9 * Pb + 7.948E8 * Pt + 2.934E8,
            2.344E5 - 7.761E6 * Pb2 + 1.885E7 * PbPt + 8.434E6 * Pb + 1.593e6 * Pt - 1.403e6 * Pt2 - 1.714e7 * Pb2 * Pt,
            -33269 * Pb * Pt2 + 5667 * Pb + 37452 * PbPt - 5311 * Pb2 + 335.3 * (Pt - Pt2)
                - 34433 * Pb2 * Pt + 30250 * Pb2 * Pt2 + 39.6,
            7.381 * (PbPt + Pb2 * Pt2 - Pb * Pt2 - Pb2 * Pt) + 0.8712 * (Pb - Pb2)
        ];
        var b = [
            8.333E10 * Pb + 1.833E9,
            7.083E8 * PbPt - 3.083E8 * Pb2 + 4.794E8 * Pb + 1.558E7 * Pt,
            844320 * Pb - 2.808e6 * Pb2 * Pt + 232280 * Pt + 4.464e6 * PbPt - 754230 * Pb2 - 1.25e6 * Pb * Pt2 - 27500 * Pt2 + 10010,
            220.2 * (Pb - Pb2) + 8310 * PbPt - 7409 * Pb2 * Pt + 100.1 * Pt + 2750 * Pb2 * Pt2 - 60.6 * Pt2 - 3294.5 * Pb * Pt2,
            2.202 * (PbPt - Pb2 * Pt) + 1.331 * (Pb2 * Pt2 - Pb * Pt2)
        ];
        // digital filter = analog prototype at the warped frequency (bilinear, matched at Fc)
        var K = 2 * Math.PI * TOOB_FC / Math.tan (Math.PI * TOOB_FC / TOOB_FS);
        var w = K * Math.tan (Math.PI * f / TOOB_FS);
        // s = jw, so s^k cycles 1, jw, -w^2, -jw^3, w^4
        var nr = 0, ni = 0, dr = 0, di = 0, p = 1;
        for (var k = 0; k < 5; k++)
        {
            var re = 0, im = 0;
            switch (k & 3) { case 0: re = p; break; case 1: im = p; break; case 2: re = -p; break; case 3: im = -p; break; }
            nr += b[k] * re; ni += b[k] * im; dr += a[k] * re; di += a[k] * im;
            p *= w;
        }
        var mag = Math.sqrt ((nr * nr + ni * ni) / (dr * dr + di * di));
        return 20 * Math.log10 (mag) + (2 * mid - 1) * 15 + 17.41;
    }

    // The EQ response plot: 30 Hz .. 22 kHz on a log scale, +/-20 dB, drawn from the
    // bass, mid and treble knobs the way the plugin itself computes its response.
    function draw_eq (icon)
    {
        var s = icon.data ('toobEq');
        if (!s) { s = {bass: 0.5, mid: 0.5, treble: 0.5}; icon.data ('toobEq', s); }
        var W = 158, H = 93, N = 80, pts = [];
        var lo = Math.log (30), hi = Math.log (22050);
        for (var i = 0; i < N; i++)
        {
            var f = Math.exp (lo + (hi - lo) * i / (N - 1));
            // with all three knobs exactly centred the plugin bypasses its tone filter,
            // so the response is dead flat (the native plot shows the same)
            var flat = (s.bass == 0.5 && s.mid == 0.5 && s.treble == 0.5);
            var db = flat ? 0 : toob_response_db (f, s.bass, s.mid, s.treble);
            if (!(db > -20)) db = -20;
            if (db > 20) db = 20;
            pts.push ((W * i / (N - 1)).toFixed (1) + ',' + (H / 2 - db / 20 * H / 2).toFixed (1));
        }
        var line = icon.find ('.toob-plot-curve polyline');
        if (line.length) line[0].setAttribute ('points', pts.join (' '));
    }

    function set_eq (icon, symbol, value)
    {
        var s = icon.data ('toobEq');
        if (!s) { s = {bass: 0.5, mid: 0.5, treble: 0.5}; icon.data ('toobEq', s); }
        if (symbol != 'bass' && symbol != 'mid' && symbol != 'treble') return;
        s[symbol] = value;
        draw_eq (icon);
    }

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

    // Shows the loaded file's name, and keeps its full path where the folder
    // browser can find it.
    function set_path (icon, role, value, empty)
    {
        var target = icon.find ('[toob-role=' + role + ']');
        target.attr ('data-path', value || '');
        if (!value || value == 'None')
            target.text (empty);
        else
            target.text (value.split('\\').pop().split('/').pop().substring(0, 48));
    }

    // Folder browsing over MOD's flat file list, plus the folder button that
    // opens it. Ported from the Ratatouille GUI so both plugins browse the same
    // way: from the folder of the loaded file, up to the user-files folder, and
    // down into any folder below it.
    //
    // MOD's own option rows stay in the DOM with their handlers intact and are
    // shown per folder; the folder rows and the folder button are ours. Paths
    // arrive with the host's separator, '\' on MOD Desktop for Windows and '/'
    // on the pedal, so every path is normalised before it is used as a tree key.
    function setup_browser (icon)
    {
        var q = window.jQuery || window.$;
        var ALLTYPES = 'nammodel,aidadspmodel,nam,aidiax,json,ir,cabsim,wav,audio,audioloop,audiotrack,audiosample,speakercab,midiclip,h2drumkit,sf2,sfz,audiorecording';
        if (!q || icon.attr ('data-browser') == '1') return;
        icon.attr ('data-browser', '1');

        function clean (p) { return (p || '').replace (/^dir:\/\//, '').replace (/\\/g, '/'); }
        function up (p) { var i = p.lastIndexOf ('/'); return i < 0 ? '' : p.substring (0, i); }

        var leaves = {}, known = {}, groups = [], root = null;

        icon.find ('.mod-enumerated').each (function () {
            var e = q(this), list = e.find ('.mod-enumerated-list');
            var opts = list.find ('[mod-role=enumeration-option]');
            if (opts.length == 0) return;
            opts.each (function () {
                var o = q(this), raw = o.attr ('mod-parameter-value') || '';
                if (raw.indexOf ('dir://') == 0)
                {
                    // mod-ui lists the folders as well; they are the tree here,
                    // not entries to pick
                    o.attr ('data-kind', 'dir');
                    leaves[clean (raw)] = true;
                }
                else if (/^[a-z0-9+.-]+:\/\//i.test (raw))
                    o.attr ('data-kind', 'special');     // MOD's own 'Browse tones'
                else
                {
                    o.attr ('data-kind', 'file');
                    o.attr ('data-dir', up (clean (raw)));
                    leaves[up (clean (raw))] = true;
                }
            });
            groups.push ({e: e, list: list, opts: opts,
                          sel: e.find ('.mod-enumerated-selected'), dir: null});
        });
        if (groups.length == 0) return;

        // one tree for the whole pedal, so every row browses the same structure
        for (var d in leaves)
        {
            if (root === null) { root = d; continue; }
            while (root.length && d != root && d.substring (0, root.length + 1) != root + '/')
                root = up (root);
        }
        if (!root) return;
        var uf = root.toLowerCase ().indexOf ('/user-files');
        if (uf > 0) root = root.substring (0, uf + 11);

        function note (dir)
        {
            var c = dir, fresh = false;
            while (c.length > root.length && c.indexOf (root + '/') == 0)
            {
                if (!known[c]) { known[c] = true; fresh = true; }
                c = up (c);
            }
            return fresh;
        }
        for (var l in leaves) note (l);

        function add_row (g, label, dir)
        {
            q('<div class="mod-browser-row"></div>').text (label)
                .on ('mousedown click', function (ev) {
                    ev.stopPropagation ();
                    ev.preventDefault ();
                    render (g, dir);
                })
                .prependTo (g.list);
        }

        function render (g, dir)
        {
            g.dir = dir;
            g.list.find ('.mod-browser-row').remove ();
            // a folder holds what is in it: the folders below it, added as rows
            // further down, and its own files -- nothing from deeper in
            g.opts.each (function () {
                var o = q(this), k = o.attr ('data-kind');
                if (k == 'special') o.show ();
                else if (k == 'dir') o.hide ();
                else if (o.attr ('data-dir') == dir) o.show ();
                else o.hide ();
            });
            var names = [];
            for (var f in known)
                if (up (f) == dir) names.push (f.substring (dir.length + 1));
            names.sort (function (a, b) { return a.toLowerCase () > b.toLowerCase () ? 1 : -1; });
            for (var i = names.length - 1; i >= 0; i--)
                add_row (g, '/' + names[i], dir + '/' + names[i]);
            if (dir != root)
                add_row (g, '.. (up)', up (dir));
        }

        function dir_of (g)
        {
            var d = up (clean (g.sel.attr ('data-path') || ''));
            while (d.length > root.length && !known[d]) d = up (d);
            return (d == root || known[d]) ? d : root;
        }

        function open_list (g)  { render (g, dir_of (g)); g.list.addClass ('toob-open').show (); }
        function close_list (g) { g.list.removeClass ('toob-open').hide (); }
        function toggle_list (g) { if (g.list.hasClass ('toob-open')) close_list (g); else open_list (g); }

        for (var i = 0; i < groups.length; i++) (function (g) {
            // A click on the file-name box opens the list. This listens in the
            // capture phase, ahead of mod-ui's own toggle, so the two cannot
            // cancel each other out.
            g.e[0].addEventListener ('click', function (ev) {
                var t = ev.target;
                if (!g.sel[0].contains (t) && t !== g.sel[0]) return;
                ev.stopPropagation ();
                ev.preventDefault ();
                toggle_list (g);
            }, true);
            // choosing a file closes the list again
            g.list.on ('click', '[mod-role=enumeration-option]', function () {
                var o = q(this);
                if (o.attr ('data-kind') == 'file') setTimeout (function () { close_list (g); }, 0);
            });
            render (g, root);
        }) (groups[i]);

        // a list opened by the folder button closes again on a click elsewhere
        q(document).on ('mousedown', function (ev) {
            for (var i = 0; i < groups.length; i++)
                if (groups[i].list.hasClass ('toob-open')
                    && !q.contains (groups[i].e.parent ()[0], ev.target))
                    close_list (groups[i]);
        });

        // folders mod-ui knows from other file types, so the tree reads the
        // same here as on the pedal's own display
        q.getJSON ('/files/list?types=' + encodeURIComponent (ALLTYPES), function (data) {
            var files = (data && data.files) || [], fresh = false;
            for (var i = 0; i < files.length; i++)
                if (note (up (clean (files[i].fullname || ''))))
                    fresh = true;
            if (fresh)
                for (var j = 0; j < groups.length; j++)
                    render (groups[j], groups[j].dir || root);
        });
    }


    // Presets. mod-ui puts the plugin's presets in the list; it loads one when the
    // mod-role="presets" element fires "change" with the preset URI as its value, and
    // marks the current one with the class "selected" (also when it was loaded elsewhere).
    // Once a value or selection differs from what the preset set, a save symbol appears in the box.
    var OUTPUT_PORTS = ['trimOut', 'gainEnable'];   // meters etc.: they move on their own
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

    if (event.type == 'start') {
        try { setup_presets (event.icon); } catch (e) { }
        try { check_model_slot (event.icon); setup_browser (event.icon); } catch (e) { }
        try { setup_value_fields (event.icon); } catch (e) { }
        set_meter (event.icon, -35.0);
        draw_eq (event.icon);
        if (event.ports) {
            for (var i = 0; i < event.ports.length; i++) {
                var p = event.ports[i];
                track_change (event.icon, p.symbol, p.value);
                if (p.symbol == 'trimOut')    set_meter (event.icon, p.value);
                if (p.symbol == 'gainEnable') set_gain_enable (event.icon, p.value);
                set_eq (event.icon, p.symbol, p.value);
            }
        }
    } else if (event.type == 'change') {
        track_change (event.icon, event.uri || event.symbol, event.value);
        if (event.uri == MODEL_URI)       set_path (event.icon, 'model', event.value, 'None');
        else if (event.symbol == 'trimOut')    set_meter (event.icon, event.value);
        else if (event.symbol == 'gainEnable') set_gain_enable (event.icon, event.value);
        else set_eq (event.icon, event.symbol, event.value);
    }
}
