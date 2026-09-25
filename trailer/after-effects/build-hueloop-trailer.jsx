/*
  Hueloop trailer — After Effects project builder
  ------------------------------------------------
  File > Scripts > Run Script File… and pick this file (After Effects 2022 or newer).

  It builds a 1920×1080, 30 fps, 48-second comp "Hueloop Trailer" from:
    • hueloop-trailer-plates.mp4  the picture (or hueloop-trailer-plates-1…4.mp4, four 12 s parts): every preset, the studio UI, the devices and the logo,
                                  rendered by Hueloop's own engine, without the headline type
    • hueloop-trailer.wav         the soundtrack (optional)
  and adds every headline as a live, editable text layer with the same timing and motion as the
  finished trailer, plus a marker for each scene. Change a word, a font or a timing and it stays in
  sync with the cut.

  The script looks for the two files next to itself, then in ../out/, then asks.
  Fonts: Outfit and Inter (free on Google Fonts). Missing fonts are substituted by After Effects.
*/

(function () {
    var FPS = 30, DURATION = 48, W = 1920, H = 1080;
    var INK = [245 / 255, 243 / 255, 239 / 255];
    var GREY = [164 / 255, 166 / 255, 173 / 255];
    var DIM = [111 / 255, 108 / 255, 124 / 255];
    var LAVENDER = [232 / 255, 222 / 255, 255 / 255];

    var here = File($.fileName).parent;

    function find(name) {
        var places = [here.fsName + '/' + name, here.parent.fsName + '/out/' + name];
        for (var i = 0; i < places.length; i++) {
            var f = File(places[i]);
            if (f.exists) return f;
        }
        return null;
    }

    // ---- Keyframes with After Effects easing

    function dims(prop) {
        var t = prop.propertyValueType;
        if (t === PropertyValueType.TwoD) return 2;
        if (t === PropertyValueType.ThreeD) return 3;
        return 1;
    }

    /* keys: [[time, value], ...]. style "out" ≈ an expo ease-out (fast, long soft landing),
       "in" ≈ ease-in (slow start, fast exit), "both" = easy ease. */
    function keys(prop, list, style) {
        var inflOut = style === 'out' ? 8 : style === 'in' ? 75 : 50;
        var inflIn = style === 'out' ? 92 : style === 'in' ? 10 : 50;
        for (var i = 0; i < list.length; i++) prop.setValueAtTime(list[i][0], list[i][1]);
        var n = dims(prop);
        for (var a = 0; a < list.length; a++) {
            var k = prop.nearestKeyIndex(list[a][0]);
            var eIn = [], eOut = [];
            for (var d = 0; d < n; d++) {
                eIn.push(new KeyframeEase(0, inflIn));
                eOut.push(new KeyframeEase(0, inflOut));
            }
            try { prop.setTemporalEaseAtKey(k, eIn, eOut); } catch (e) {}
        }
    }

    // ---- Text layers

    /* o: text, font, size, color, tracking (px of letter-spacing), justify ('center'|'left'),
          x, y (first baseline), leading, tin/tout (layer in/out), name */
    function textLayer(comp, o) {
        var l = comp.layers.addText(o.text);
        l.name = o.name || o.text.replace(/\r/g, ' ');
        var src = l.property('ADBE Text Properties').property('ADBE Text Document');
        var td = src.value;
        td.resetCharStyle();
        td.resetParagraphStyle();
        try { td.font = o.font; } catch (e) {}
        td.fontSize = o.size;
        td.applyFill = true;
        td.fillColor = o.color || INK;
        td.applyStroke = false;
        td.tracking = Math.round((o.tracking || 0) / o.size * 1000);
        td.justification = o.justify === 'center' ? ParagraphJustification.CENTER_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY;
        if (o.leading) {
            td.autoLeading = false;
            td.leading = o.leading;
        }
        src.setValue(td);
        if (o.ranges) {
            // Per-character colors (After Effects 24.x and newer; older versions keep one color).
            try {
                var doc = src.value;
                for (var i = 0; i < o.ranges.length; i++) doc.characterRange(o.ranges[i][0], o.ranges[i][1]).fillColor = o.ranges[i][2];
                src.setValue(doc);
            } catch (e) {}
        }
        l.property('ADBE Transform Group').property('ADBE Position').setValue([o.x, o.y]);
        l.inPoint = o.tin;
        l.outPoint = o.tout;
        return l;
    }

    /* Clip each line, so words rise out of it (as in the web version). */
    function lineMasks(l, o) {
        var lines = o.text.split('\r').length;
        for (var i = 0; i < lines; i++) {
            var top = -o.size * 1.02 + i * (o.leading || 0);
            var bottom = o.size * 0.3 + i * (o.leading || 0);
            var shape = new Shape();
            shape.vertices = [[-3000, top], [3000, top], [3000, bottom], [-3000, bottom]];
            shape.closed = true;
            var mask = l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
            mask.property('ADBE Mask Shape').setValue(shape);
            mask.maskMode = MaskMode.ADD;
        }
    }

    /* Words rise into place one after another from tin, and leave upward from tout. */
    function riseWords(l, o, tin, tout, st, din) {
        var words = o.text.split(/\s+/).length;
        st = st || 0.07;
        din = din || 0.85;
        function animator(name, offset) {
            // (Looked up afresh each time: adding properties can invalidate older references.)
            var a = l.property('ADBE Text Properties').property('ADBE Text Animators').addProperty('ADBE Text Animator');
            a.name = name;
            a.property('ADBE Text Animator Properties').addProperty('ADBE Text Position 3D').setValue([0, offset, 0]);
            var sel = a.property('ADBE Text Selectors').addProperty('ADBE Text Selector');
            var adv = sel.property('ADBE Text Range Advanced');
            // Based on words; the default Square shape with 100% smoothness moves each word smoothly
            // as the selection's edge passes it.
            try { adv.property('ADBE Text Range Type2').setValue(3); } catch (e) {}
            return sel;
        }

        // Selected words sit below the line; the selection's start sweeps across them.
        var inSel = animator('Rise in', o.size * 1.15);
        keys(inSel.property('ADBE Text Percent Start'), [[tin, 0], [tin + (words - 1) * st + din, 100]], 'out');
        if (tout !== undefined) {
            var outSel = animator('Leave', -o.size * 1.15);
            outSel.property('ADBE Text Percent End').setValue(0);
            keys(outSel.property('ADBE Text Percent End'), [[tout, 0], [tout + (words - 1) * 0.035 + 0.4, 100]], 'in');
        }
        lineMasks(l, o);
    }

    function fadeUp(l, tin, tout, dy) {
        var pos = l.property('ADBE Transform Group').property('ADBE Position');
        var p = pos.value;
        dy = dy || 30;
        keys(pos, [[tin, [p[0], p[1] + dy]], [tin + 0.8, p]], 'out');
        var op = l.property('ADBE Transform Group').property('ADBE Opacity');
        keys(op, [[tin, 0], [tin + 0.8, 100]], 'out');
        if (tout !== undefined) keys(op, [[tout, 100], [tout + 0.35, 0]], 'in');
    }

    function blur(l) {
        var fx = l.property('ADBE Effect Parade').addProperty('ADBE Gaussian Blur 2');
        try { fx.property('ADBE Gaussian Blur 2-0003').setValue(1); } catch (e) {} // repeat edge pixels
        return fx.property('ADBE Gaussian Blur 2-0001');
    }

    // ---- Build

    // One plates file, or the same picture in four 12-second parts (hueloop-trailer-plates-1…4.mp4).
    var platesFiles = [];
    var single = find('hueloop-trailer-plates.mp4');
    if (single) platesFiles.push(single);
    else for (var pi = 1; pi <= 4; pi++) if (find('hueloop-trailer-plates-' + pi + '.mp4')) platesFiles.push(find('hueloop-trailer-plates-' + pi + '.mp4'));
    if (!platesFiles.length) {
        var picked = File.openDialog('Select hueloop-trailer-plates.mp4');
        if (picked) platesFiles.push(picked);
    }
    if (!platesFiles.length) {
        alert('The plates video is needed: hueloop-trailer-plates.mp4 (or hueloop-trailer-plates-1…4.mp4)');
        return;
    }
    var audioFile = find('hueloop-trailer.wav');

    app.beginUndoGroup('Build Hueloop trailer');
    var proj = app.project || app.newProject();

    var folder = proj.items.addFolder('Hueloop Trailer');
    var comp = proj.items.addComp('Hueloop Trailer', W, H, 1, DURATION, FPS);
    comp.parentFolder = folder;
    comp.bgColor = [6 / 255, 6 / 255, 9 / 255];

    var partLength = DURATION / platesFiles.length;
    for (var pf = platesFiles.length - 1; pf >= 0; pf--) {
        var plates = proj.importFile(new ImportOptions(platesFiles[pf]));
        plates.parentFolder = folder;
        var platesLayer = comp.layers.add(plates);
        platesLayer.startTime = pf * partLength;
        platesLayer.name = platesFiles.length > 1 ? 'Plates ' + (pf + 1) + ' (Hueloop engine)' : 'Plates (Hueloop engine)';
        platesLayer.locked = true;
    }
    if (audioFile) {
        var audio = proj.importFile(new ImportOptions(audioFile));
        audio.parentFolder = folder;
        var audioLayer = comp.layers.add(audio);
        audioLayer.name = 'Soundtrack (120 BPM)';
        audioLayer.moveToEnd();
    }

    var scenes = [[0, 'Void'], [5, 'Flat'], [7.45, 'Ignition'], [8.35, 'Title'], [13.5, 'Montage'],
        [22, 'Wall — 01 Pick a preset'], [25.62, 'Studio — 02 Make it yours'], [32, 'Life — 03 Bring it to life'],
        [37, 'Export — 04 Export anywhere'], [42.3, 'Finale'], [43.75, 'Logo lands']];
    for (var s = 0; s < scenes.length; s++) comp.markerProperty.setValueAtTime(scenes[s][0], new MarkerValue(scenes[s][1]));

    var BOLD = 'Outfit-Bold', SEMI = 'Outfit-SemiBold', XBOLD = 'Outfit-ExtraBold', BODY = 'Inter-Regular';

    // 1. The void
    var big = { font: BOLD, size: 112, tracking: -5.04, justify: 'center', x: 960, y: 537 };
    function bigLine(text, tin, tout, extra) {
        var o = { text: text, tin: tin, tout: tout + 0.5 };
        for (var k in big) o[k] = big[k];
        if (extra) for (var k2 in extra) o[k2] = extra[k2];
        var l = textLayer(comp, o);
        riseWords(l, o, tin, tout, extra && extra.st, extra && extra.din);
        return l;
    }
    bigLine('Every intro.', 1.0, 1.55);
    bigLine('Every stream.', 1.8, 2.35);
    bigLine('Every slide.', 2.6, 3.15);
    bigLine('It all starts with a background.', 3.4, 4.55, { st: 0.06, ranges: [[19, 32, DIM]] });
    // 2. Flat
    bigLine('Most of them just… sit there.', 5.35, 6.85, { font: SEMI, color: GREY, st: 0.09 });

    // 3. Title
    var th = { font: BOLD, size: 196, tracking: -10.78 };
    var th1 = textLayer(comp, { text: 'Backgrounds that', font: th.font, size: th.size, tracking: th.tracking, justify: 'center', x: 960, y: 513, tin: 7.45, tout: 13.5 });
    riseWords(th1, { text: 'Backgrounds that', size: 196 }, 8.35, undefined, 0.09, 0.95);
    var th2 = textLayer(comp, { text: 'come alive.', font: th.font, size: th.size, tracking: th.tracking, justify: 'center', x: 960, y: 695, color: LAVENDER, tin: 7.45, tout: 13.5 });
    riseWords(th2, { text: 'come alive.', size: 196 }, 8.7, undefined, 0.09, 0.95);
    // The title leaves in a blur.
    var titleNull = comp.layers.addNull();
    titleNull.name = 'Title exit';
    titleNull.property('ADBE Transform Group').property('ADBE Position').setValue([960, 540]);
    titleNull.inPoint = 7.45;
    titleNull.outPoint = 13.5;
    th1.parent = titleNull;
    th2.parent = titleNull;
    keys(titleNull.property('ADBE Transform Group').property('ADBE Scale'), [[12.85, [100, 100, 100]], [13.45, [106, 106, 100]]], 'in');
    var titleLayers = [th1, th2];
    for (var i = 0; i < titleLayers.length; i++) {
        keys(titleLayers[i].property('ADBE Transform Group').property('ADBE Opacity'), [[12.85, 100], [13.45, 0]], 'in');
        keys(blur(titleLayers[i]), [[12.85, 0], [13.45, 48]], 'in');
    }

    // 4. Montage words, on the cuts
    var mega = [[13.5, 14.5, 'Auroras.'], [14.5, 15.5, 'Glass.'], [15.5, 16.5, 'Chrome.'], [16.5, 17.5, 'Space.'], [17.5, 18.5, 'Sparkles.']];
    for (var m = 0; m < mega.length; m++) {
        var a = mega[m][0], b = mega[m][1];
        var ml = textLayer(comp, { text: mega[m][2], font: XBOLD, size: 280, tracking: -16.8, justify: 'center', x: 960, y: 783, tin: a, tout: b });
        // Scale around the word's middle.
        ml.property('ADBE Transform Group').property('ADBE Anchor Point').setValue([0, -100]);
        ml.property('ADBE Transform Group').property('ADBE Position').setValue([960, 683]);
        keys(ml.property('ADBE Transform Group').property('ADBE Scale'), [[a, [118, 118, 100]], [a + 0.35, [100, 100, 100]]], 'out');
        keys(ml.property('ADBE Transform Group').property('ADBE Opacity'), [[a, 0], [a + 0.35, 100], [b - 0.12, 100], [b, 0]], 'out');
        keys(blur(ml), [[a, 36], [a + 0.35, 0]], 'out');
    }

    // 5–8. The four steps (the small eyebrow labels stay in the plates)
    function title(text, x, y, size, tin, tout, lead) {
        var o = { text: text, font: BOLD, size: size, tracking: -size * 0.055, justify: 'left', x: x, y: y, leading: lead, tin: tin - 0.05, tout: tout };
        var l = textLayer(comp, o);
        riseWords(l, o, tin, undefined);
        return l;
    }
    function lede(text, x, y, size, tin, tout, fadeOut) {
        var l = textLayer(comp, { text: text, font: BODY, size: size, color: [0.78, 0.78, 0.8], justify: 'left', x: x, y: y, leading: Math.round(size * 1.4), tin: tin, tout: tout });
        fadeUp(l, tin, fadeOut);
        return l;
    }
    var wallH = textLayer(comp, { text: '146 presets.', font: BOLD, size: 150, tracking: -8.25, justify: 'left', x: 120, y: 794, tin: 23.1, tout: 25.7 });
    riseWords(wallH, { text: '146 presets.', size: 150 }, 23.15, 24.62);
    lede('Auroras, glass, chrome, space, sparkles and\reveryday classics.', 120, 873, 32, 23.45, 25.7, 24.65);

    title('Any color.\rAny mood.', 110, 444, 112, 26.2, 32, 106);
    lede('Swap the colors in one click, then\rshape the light with curves, warp and\rgrain.', 110, 622, 28, 26.6, 32);

    title('Every design\rmoves.', 120, 335, 136, 32.25, 37, 129);
    lede('Seamless loops. Keyframe any setting.', 120, 541, 32, 32.6, 37);

    var exportH = textLayer(comp, { text: 'Ship it everywhere.', font: BOLD, size: 110, tracking: -6.05, justify: 'center', x: 960, y: 226, tin: 37.15, tout: 42.75 });
    riseWords(exportH, { text: 'Ship it everywhere.', size: 110 }, 37.2, undefined);
    keys(exportH.property('ADBE Transform Group').property('ADBE Opacity'), [[42.3, 100], [42.75, 0]], 'in');

    comp.openInViewer();
    app.endUndoGroup();
    alert('Hueloop trailer built.\n\nEvery headline is a live text layer; the picture is the plates video. Markers show each scene.');
})();
