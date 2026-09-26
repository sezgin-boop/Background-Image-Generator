/*
  Hueloop — sneak peek (vertical story, 13 s)
  --------------------------------------------
  Builds the After Effects project and saves it as "Hueloop Sneak Peek.aep" next to this script.
  Run it from File > Scripts > Run Script File… (or let "Make Sneak Peek.command" run it).

  Expects, next to this script:
    footage/*.mp4 + footage/clips.json   the backgrounds, rendered by Hueloop's own engine
    hueloop-sneak-peek.wav               the music (128.6 BPM: a beat is exactly 14 frames)
    wheel.png                            the color wheel inside the logo's "o"
  Fonts: Outfit (Bold, Black), Inter (Regular, SemiBold), JetBrains Mono (Medium).

  Everything except the backgrounds is built here as native, editable layers: the spark, every
  line of text, the curve and cursor, the logo, the flashes, the grain and the vignette.

  The story (frames at 30 fps):
    0–91     The void: a spark in the dark. "Every intro. Every stream. Every slide."
             "It all starts with a background."
    91–112   Ignition: the spark flares and bursts open into Phantom Arc.
    112–182  "Shape the light.": a cursor drags Comet Light's curve and the light follows.
    182–252  "Every design moves.": five presets, one per beat.
    252–308  "Coming soon".
    308–390  The spark flies into the logo's "o". "Follow for launch".
*/

(function () {
    var FPS = 30, W = 1080, H = 1920, FRAMES = 390;
    var errors = [];
    var here = File($.fileName).parent;

    function t(frame) { return frame / FPS; }
    function rgb(hex) {
        return [parseInt(hex.substr(1, 2), 16) / 255, parseInt(hex.substr(3, 2), 16) / 255, parseInt(hex.substr(5, 2), 16) / 255];
    }
    var INK = rgb('#f5f3ef'), DIM = rgb('#6f6c7c'), BG = rgb('#060609'), NIGHT = rgb('#0b0b10'), LAVENDER = rgb('#d9ccff');
    var BOLD = 'Outfit-Bold', BLACK = 'Outfit-Black', BODY = 'Inter-Regular', BODY_SEMI = 'Inter-SemiBold', MONO = 'JetBrainsMono-Medium';

    /* Runs one part of the build; a failure is reported at the end instead of stopping it all. */
    function step(name, fn) {
        try { fn(); } catch (e) { errors.push(name + ': ' + e.toString() + (e.line ? ' (line ' + e.line + ')' : '')); }
    }

    function fileHere(rel) { return File(here.fsName + '/' + rel); }

    // ---- The edit, from the footage renderer

    var clipsFile = fileHere('footage/clips.json');
    if (!clipsFile.exists) {
        alert('footage/clips.json is missing.\nRender the footage first (Make Sneak Peek.command), then run this script again.');
        return;
    }
    clipsFile.encoding = 'UTF-8';
    clipsFile.open('r');
    var edit = eval('(' + clipsFile.read() + ')');
    clipsFile.close();

    // ---- Keyframe helpers

    function dims(prop) {
        var v = prop.propertyValueType;
        if (v === PropertyValueType.TwoD) return 2;
        if (v === PropertyValueType.ThreeD) return 3;
        return 1;
    }

    /* keys: [[frame, value], ...]. "out": fast start, long soft landing. "in": slow start, fast
       exit. "both": easy ease. "linear": no easing. */
    function keys(prop, list, style) {
        for (var i = 0; i < list.length; i++) prop.setValueAtTime(t(list[i][0]), list[i][1]);
        if (style === 'linear') return;
        var inflOut = style === 'out' ? 10 : style === 'in' ? 80 : 60;
        var inflIn = style === 'out' ? 90 : style === 'in' ? 12 : 60;
        var n = dims(prop);
        for (var j = 0; j < list.length; j++) {
            var k = prop.nearestKeyIndex(t(list[j][0]));
            var eIn = [], eOut = [];
            for (var d = 0; d < n; d++) {
                eIn.push(new KeyframeEase(0, inflIn));
                eOut.push(new KeyframeEase(0, inflOut));
            }
            try { prop.setTemporalEaseAtKey(k, eIn, eOut); } catch (e) {}
        }
    }

    function tr(layer, name) { return layer.property('ADBE Transform Group').property(name); }

    function span(layer, fin, fout) {
        layer.inPoint = t(fin);
        layer.outPoint = t(fout);
    }

    function blurFx(layer) {
        var fx = layer.property('ADBE Effect Parade').addProperty('ADBE Gaussian Blur 2');
        try { fx.property('ADBE Gaussian Blur 2-0003').setValue(1); } catch (e) {}
        return fx.property('ADBE Gaussian Blur 2-0001');
    }

    function shadowFx(layer, softness) {
        var fx = layer.property('ADBE Effect Parade').addProperty('ADBE Drop Shadow');
        try { fx.property('ADBE Drop Shadow-0002').setValue(150); } catch (e) {} // opacity (0–255)
        try { fx.property('ADBE Drop Shadow-0004').setValue(0); } catch (e) {} // distance
        try { fx.property('ADBE Drop Shadow-0005').setValue(softness || 60); } catch (e) {}
    }

    // ---- Shapes

    function shapeLayer(comp, name) {
        var l = comp.layers.addShape();
        l.name = name;
        tr(l, 'ADBE Anchor Point').setValue([0, 0]);
        tr(l, 'ADBE Position').setValue([0, 0]);
        return l;
    }
    function group(parent, name) {
        var g = parent.property('ADBE Root Vectors Group') ? parent.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group') : parent.property('ADBE Vectors Group').addProperty('ADBE Vector Group');
        g.name = name;
        return g;
    }
    function contents(g) { return g.property('ADBE Vectors Group'); }
    function fill(g, color, opacity) {
        var f = contents(g).addProperty('ADBE Vector Graphic - Fill');
        f.property('ADBE Vector Fill Color').setValue(color);
        if (opacity !== undefined) f.property('ADBE Vector Fill Opacity').setValue(opacity);
        return f;
    }
    function stroke(g, color, width) {
        var s = contents(g).addProperty('ADBE Vector Graphic - Stroke');
        s.property('ADBE Vector Stroke Color').setValue(color);
        s.property('ADBE Vector Stroke Width').setValue(width);
        return s;
    }
    function pathShape(verts, inT, outT, closed) {
        var s = new Shape();
        s.vertices = verts;
        s.inTangents = inT;
        s.outTangents = outT;
        s.closed = closed;
        return s;
    }
    function ellipse(g, size) {
        var e = contents(g).addProperty('ADBE Vector Shape - Ellipse');
        e.property('ADBE Vector Ellipse Size').setValue(size);
        return e;
    }
    function groupPos(g) { return g.property('ADBE Vector Transform Group').property('ADBE Vector Position'); }

    /* A circle as a mask path (4 points). */
    function circlePath(cx, cy, r) {
        var k = r * 0.5523;
        return pathShape([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]],
            [[-k, 0], [0, -k], [k, 0], [0, k]], [[k, 0], [0, k], [-k, 0], [0, -k]], true);
    }

    // ---- Text

    /* o: text, font, size, color, tracking (1/1000 em), justify, x, y (first baseline), leading */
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
        td.tracking = o.tracking || 0;
        td.justification = o.justify === 'left' ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
        if (o.leading) {
            td.autoLeading = false;
            td.leading = o.leading;
        }
        src.setValue(td);
        if (o.ranges) {
            // Per-character color (After Effects 24.3 and newer).
            try {
                var doc = src.value;
                for (var i = 0; i < o.ranges.length; i++) doc.characterRange(o.ranges[i][0], o.ranges[i][1]).fillColor = o.ranges[i][2];
                src.setValue(doc);
            } catch (e) {}
        }
        tr(l, 'ADBE Position').setValue([o.x === undefined ? W / 2 : o.x, o.y]);
        return l;
    }

    /* Clip each line so the words rise out of it. */
    function lineMasks(l, size, lines, leading) {
        for (var i = 0; i < lines; i++) {
            var top = -size * 1.05 + i * (leading || 0);
            var bottom = size * 0.32 + i * (leading || 0);
            var m = l.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
            m.property('ADBE Mask Shape').setValue(pathShape([[-3000, top], [3000, top], [3000, bottom], [-3000, bottom]], [[0, 0], [0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], true));
            m.maskMode = MaskMode.ADD;
        }
    }

    /* Words (or characters) rise into place one after another from frame fin; leave upward from fout. */
    function rise(l, size, fin, dur, fout, byChars) {
        function animator(name, offset) {
            var a = l.property('ADBE Text Properties').property('ADBE Text Animators').addProperty('ADBE Text Animator');
            a.name = name;
            a.property('ADBE Text Animator Properties').addProperty('ADBE Text Position 3D').setValue([0, offset, 0]);
            var sel = a.property('ADBE Text Selectors').addProperty('ADBE Text Selector');
            try { sel.property('ADBE Text Range Advanced').property('ADBE Text Range Type2').setValue(byChars ? 1 : 3); } catch (e) {}
            return sel;
        }
        var inSel = animator('Rise in', size * 1.2);
        keys(inSel.property('ADBE Text Percent Start'), [[fin, 0], [fin + dur, 100]], 'out');
        if (fout !== undefined) {
            var outSel = animator('Leave', -size * 1.2);
            outSel.property('ADBE Text Percent End').setValue(0);
            keys(outSel.property('ADBE Text Percent End'), [[fout, 0], [fout + 7, 100]], 'in');
        }
    }

    /* Put a text layer's anchor at the middle of its text, so it scales from there. */
    function centerAnchor(l) {
        var r = l.sourceRectAtTime(l.inPoint, false);
        var a = [r.left + r.width / 2, r.top + r.height / 2];
        var p = tr(l, 'ADBE Position').value;
        tr(l, 'ADBE Anchor Point').setValue(a);
        tr(l, 'ADBE Position').setValue([p[0] + a[0], p[1] + a[1]]);
    }

    // ---- The spark: a four-pointed star (the logo's) with a soft glow, 40 px at 100%

    var STAR = pathShape([[0, -20], [20, 0], [0, 20], [-20, 0]],
        [[-2, 16], [-16, -2], [2, -16], [16, 2]], [[2, 16], [-16, 2], [-2, -16], [16, -2]], true);

    function spark(comp, name, fin, fout) {
        var glow = shapeLayer(comp, name + ' glow');
        var g = group(glow, 'Glow');
        ellipse(g, [320, 320]);
        fill(g, LAVENDER);
        blurFx(glow).setValue(90);
        var core = group(glow, 'Core');
        ellipse(core, [70, 70]);
        fill(core, [1, 1, 1], 70);
        var star = shapeLayer(comp, name);
        var sg = group(star, 'Star');
        contents(sg).addProperty('ADBE Vector Shape - Group').property('ADBE Vector Shape').setValue(STAR);
        fill(sg, [1, 1, 1]);
        glow.parent = star;
        tr(glow, 'ADBE Position').setValue([0, 0]);
        // Twinkle and a slow turn on top of the keyframes.
        tr(star, 'ADBE Scale').expression = 'var k = 1 + 0.12 * Math.sin(time * 6.3) + 0.05 * Math.sin(time * 17); [value[0] * k, value[1] * k];';
        tr(star, 'ADBE Rotate Z').expression = 'value + time * 25;';
        span(star, fin, fout);
        span(glow, fin, fout);
        return { star: star, glow: glow };
    }

    // =============================================================================================
    // Build

    app.beginUndoGroup('Build Hueloop sneak peek');
    var proj = app.newProject() || app.project;
    var folder = proj.items.addFolder('Hueloop Sneak Peek');
    var footFolder = proj.items.addFolder('Footage');
    footFolder.parentFolder = folder;
    var comp = proj.items.addComp('Hueloop Sneak Peek', W, H, 1, FRAMES / FPS, FPS);
    comp.parentFolder = folder;
    comp.bgColor = BG;

    var marks = [[0, 'Void'], [91, 'Ignition'], [112, 'Shape the light'], [182, 'Every design moves'], [252, 'Coming soon'], [308, 'Logo'], [329, 'Spark lands']];
    for (var mk = 0; mk < marks.length; mk++) comp.markerProperty.setValueAtTime(t(marks[mk][0]), new MarkerValue(marks[mk][1]));

    // ---- Background and footage (added bottom to top)

    var bgLayer = comp.layers.addSolid(BG, 'Background', W, H, 1);
    bgLayer.locked = true;

    var clip = {};
    function footage(name) {
        for (var i = 0; i < edit.clips.length; i++) {
            if (edit.clips[i].name !== name) continue;
            var c = edit.clips[i];
            var item = proj.importFile(new ImportOptions(fileHere('footage/' + c.file)));
            item.parentFolder = footFolder;
            try { item.mainSource.conformFrameRate = FPS; } catch (e) {}
            var l = comp.layers.add(item);
            l.name = name + ' · ' + c.preset;
            l.startTime = t(c.start);
            clip[name] = l;
            return l;
        }
        throw new Error('No clip named ' + name);
    }

    step('Footage', function () {
        var soon = footage('soon');
        span(soon, 252, 308);
        keys(tr(soon, 'ADBE Opacity'), [[252, 0], [264, 100], [296, 100], [308, 0]], 'both');
        keys(tr(soon, 'ADBE Scale'), [[252, [110, 110]], [308, [100, 100]]], 'out');

        var fin = footage('final');
        span(fin, 308, FRAMES);
        keys(tr(fin, 'ADBE Opacity'), [[308, 0], [320, 100]], 'out');
        keys(tr(fin, 'ADBE Scale'), [[308, [112, 112]], [FRAMES, [100, 100]]], 'out');

        var curve = footage('curve');
        span(curve, 112, 182);
        keys(tr(curve, 'ADBE Scale'), [[112, [106, 106]], [182, [100, 100]]], 'out');

        var ign = footage('ignite');
        span(ign, 91, 112);
        keys(tr(ign, 'ADBE Scale'), [[91, [118, 118]], [112, [104, 104]]], 'out');
        // The spark bursts it open: a tiny circle mask that expands past the frame.
        var m = ign.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
        m.property('ADBE Mask Shape').setValue(circlePath(540, 960 + (1150 - 960) / 1.18, 8)); // on the spark at 118%
        m.property('ADBE Mask Feather').setValue([40, 40]);
        keys(m.property('ADBE Mask Offset'), [[91, 0], [106, 2400]], 'out');

        for (var k = 1; k <= 5; k++) {
            var mv = footage('move-' + k);
            var at = 182 + (k - 1) * 14;
            span(mv, at, at + 14);
            keys(tr(mv, 'ADBE Scale'), [[at, [108, 108]], [at + 14, [100, 100]]], 'out');
        }
    });

    step('Vignette', function () {
        var v = comp.layers.addSolid([0, 0, 0], 'Vignette', W, H, 1);
        var m = v.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
        m.property('ADBE Mask Shape').setValue(circlePath(540, 960, 900));
        m.property('ADBE Mask Feather').setValue([700, 700]);
        m.inverted = true;
        tr(v, 'ADBE Scale').setValue([100, 120]);
        tr(v, 'ADBE Opacity').setValue(55);
    });

    // ---- 1. The void

    var intro;
    step('Spark (opening)', function () {
        intro = spark(comp, 'Spark', 0, 100);
        tr(intro.star, 'ADBE Position').setValue([540, 1150]);
        keys(tr(intro.star, 'ADBE Scale'), [[2, [0, 0]], [14, [100, 100]], [80, [100, 100]], [89, [460, 460]], [98, [0, 0]]], 'out');
        keys(tr(intro.star, 'ADBE Rotate Z'), [[80, 0], [96, 90]], 'out');
        keys(tr(intro.glow, 'ADBE Opacity'), [[2, 0], [14, 70], [80, 70], [89, 100], [98, 0]], 'out');
    });

    step('Opening lines', function () {
        var lines = [['Every intro.', 7, 18], ['Every stream.', 21, 32], ['Every slide.', 35, 46]];
        for (var i = 0; i < lines.length; i++) {
            var l = textLayer(comp, { text: lines[i][0], font: BOLD, size: 118, tracking: -45, y: 940 });
            span(l, lines[i][1], lines[i][2] + 8);
            rise(l, 118, lines[i][1], 10, lines[i][2]);
            lineMasks(l, 118, 1);
        }
        var last = textLayer(comp, { text: 'It all starts with\ra background.', font: BOLD, size: 118, tracking: -45, y: 880, leading: 128, ranges: [[19, 32, DIM]] });
        span(last, 49, 90);
        rise(last, 118, 49, 14, 80);
        lineMasks(last, 118, 2, 128);
    });

    // ---- 2. Ignition: a ring races out with the reveal

    step('Ignition ring', function () {
        var ring = shapeLayer(comp, 'Ignition ring');
        var g = group(ring, 'Ring');
        ellipse(g, [16, 16]);
        groupPos(g).setValue([540, 1150]);
        stroke(g, [1, 1, 1], 6);
        blurFx(ring).setValue(6);
        span(ring, 91, 107);
        keys(contents(g).property('ADBE Vector Shape - Ellipse').property('ADBE Vector Ellipse Size'), [[91, [16, 16]], [106, [4816, 4816]]], 'out');
        keys(tr(ring, 'ADBE Opacity'), [[91, 100], [106, 0]], 'linear');
    });

    // ---- 3. Shape the light: the curve, its points and the cursor

    var cf = edit.curve.frames, cStart = edit.curve.start, DRAG = edit.curve.drag;
    function pointsAt(frame) { return cf[Math.max(0, Math.min(cf.length - 1, frame - cStart))]; }
    function curvePath(p) {
        var inT = [], outT = [];
        for (var i = 0; i < p.length; i++) {
            var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
            var d = [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
            outT.push(d);
            inT.push([-d[0], -d[1]]);
        }
        return pathShape(p, inT, outT, false);
    }

    step('Curve', function () {
        var layer = shapeLayer(comp, 'Curve');
        var g = group(layer, 'Curve');
        contents(g).addProperty('ADBE Vector Shape - Group');
        var s = stroke(g, [1, 1, 1], 4);
        try {
            var dashes = s.property('ADBE Vector Stroke Dashes');
            dashes.addProperty('ADBE Vector Stroke Dash 1').setValue(14);
            dashes.addProperty('ADBE Vector Stroke Gap 1').setValue(14);
        } catch (e) {}
        var times = [], values = [];
        for (var f = 112; f <= 182; f++) {
            times.push(t(f));
            values.push(curvePath(pointsAt(f)));
        }
        contents(g).property('ADBE Vector Shape - Group').property('ADBE Vector Shape').setValuesAtTimes(times, values);

        // The points: the dragged one follows the cursor, the rest stay put.
        var home = pointsAt(112);
        for (var i = 0; i < home.length; i++) {
            var hg = group(layer, i === DRAG ? 'Point (dragged)' : 'Point ' + (i + 1));
            ellipse(hg, [24, 24]);
            fill(hg, i === DRAG ? [1, 1, 1] : NIGHT);
            stroke(hg, [1, 1, 1], 5);
            if (i === DRAG) {
                var pt = [], pv = [];
                for (var f2 = 112; f2 <= 182; f2++) {
                    pt.push(t(f2));
                    pv.push(pointsAt(f2)[DRAG]);
                }
                groupPos(hg).setValuesAtTimes(pt, pv);
            } else {
                groupPos(hg).setValue(home[i]);
            }
        }
        span(layer, 112, 182);
        keys(tr(layer, 'ADBE Opacity'), [[112, 0], [118, 100], [176, 100], [182, 0]], 'linear');
    });

    step('Cursor', function () {
        // The arrow, 4× the site's 24 px cursor, with its tip at the layer's anchor.
        var c = shapeLayer(comp, 'Cursor');
        var g = group(c, 'Arrow');
        var pts = [[4, 2], [19, 12.5], [12.4, 13.7], [16.4, 21], [13.7, 22.4], [9.7, 15.1], [4, 20]];
        var v = [], z = [];
        for (var i = 0; i < pts.length; i++) {
            v.push([(pts[i][0] - 4) * 4, (pts[i][1] - 2) * 4]);
            z.push([0, 0]);
        }
        contents(g).addProperty('ADBE Vector Shape - Group').property('ADBE Vector Shape').setValue(pathShape(v, z, z, true));
        fill(g, [1, 1, 1]);
        stroke(g, NIGHT, 5);
        shadowFx(c, 30);
        span(c, 112, 182);
        var grab = pointsAt(126)[DRAG];
        var pos = tr(c, 'ADBE Position');
        keys(pos, [[112, [980, 1760]], [123, grab]], 'out');
        var times = [], values = [];
        for (var f = 126; f <= edit.curve.dragFrames[1]; f++) {
            times.push(t(f));
            values.push(pointsAt(f)[DRAG]);
        }
        pos.setValuesAtTimes(times, values);
        keys(pos, [[182, [1000, 1500]]], 'in');
        keys(tr(c, 'ADBE Opacity'), [[112, 0], [116, 100], [177, 100], [182, 0]], 'linear');
        // Pressed while it drags.
        keys(tr(c, 'ADBE Scale'), [[123, [100, 100]], [126, [86, 86]], [175, [86, 86]], [178, [100, 100]]], 'both');

        var click = shapeLayer(comp, 'Click');
        var cg = group(click, 'Ripple');
        ellipse(cg, [10, 10]);
        groupPos(cg).setValue(grab);
        stroke(cg, [1, 1, 1], 5);
        span(click, 124, 138);
        keys(contents(cg).property('ADBE Vector Shape - Ellipse').property('ADBE Vector Ellipse Size'), [[124, [10, 10]], [137, [150, 150]]], 'out');
        keys(tr(click, 'ADBE Opacity'), [[124, 100], [137, 0]], 'linear');
    });

    step('"Shape the light."', function () {
        var l = textLayer(comp, { text: 'Shape the light.', font: BOLD, size: 112, tracking: -50, y: 1540 });
        span(l, 114, 182);
        rise(l, 112, 115, 12);
        lineMasks(l, 112, 1);
        shadowFx(l, 70);
    });

    // ---- 4. Every design moves

    step('"Every design moves."', function () {
        var l = textLayer(comp, { text: 'Every design\rmoves.', font: BOLD, size: 150, tracking: -55, y: 900, leading: 150 });
        span(l, 182, 252);
        centerAnchor(l); // a punch on every cut scales it from its middle
        rise(l, 150, 183, 12);
        lineMasks(l, 150, 2, 150);
        shadowFx(l, 80);
        var sc = [];
        for (var k = 1; k < 5; k++) {
            var at = 182 + k * 14;
            sc.push([at - 1, [100, 100]], [at, [106, 106]], [at + 6, [100, 100]]);
        }
        keys(tr(l, 'ADBE Scale'), sc, 'out');
    });

    // ---- 5. Coming soon: the letters close in out of a blur, and a line of light draws under them

    step('"Coming soon"', function () {
        var l = textLayer(comp, { text: 'Coming soon', font: BOLD, size: 150, tracking: -40, y: 1500, name: 'Coming soon' });
        span(l, 252, 308);
        centerAnchor(l);
        // (Properties are looked up afresh after every addition: older references go stale.)
        function animators() { return l.property('ADBE Text Properties').property('ADBE Text Animators'); }
        function props() { return animators().property(1).property('ADBE Text Animator Properties'); }
        animators().addProperty('ADBE Text Animator').name = 'Close in';
        props().addProperty('ADBE Text Tracking Amount');
        props().addProperty('ADBE Text Blur');
        props().addProperty('ADBE Text Opacity');
        animators().property(1).property('ADBE Text Selectors').addProperty('ADBE Text Selector');
        keys(props().property('ADBE Text Tracking Amount'), [[254, 420], [284, 0]], 'out');
        keys(props().property('ADBE Text Blur'), [[254, [40, 40]], [278, [0, 0]]], 'out');
        keys(props().property('ADBE Text Opacity'), [[254, 0], [268, 100]], 'out');
        keys(tr(l, 'ADBE Scale'), [[252, [108, 108]], [308, [100, 100]]], 'out');
        keys(tr(l, 'ADBE Opacity'), [[296, 100], [306, 0]], 'in');
        shadowFx(l, 80);

        var line = shapeLayer(comp, 'Light line');
        var g = group(line, 'Line');
        contents(g).addProperty('ADBE Vector Shape - Rect');
        fill(g, [1, 1, 1]);
        groupPos(g).setValue([540, 1560]);
        var glow = line.property('ADBE Effect Parade').addProperty('ADBE Glo2');
        try { glow.property('ADBE Glo2-0003').setValue(30); } catch (e) {} // radius
        span(line, 262, 308);
        keys(contents(g).property('ADBE Vector Shape - Rect').property('ADBE Vector Rect Size'), [[262, [0, 3]], [288, [720, 3]]], 'out');
        keys(tr(line, 'ADBE Opacity'), [[262, 100], [296, 100], [306, 0]], 'linear');
    });

    // ---- 6. The logo: the spark lands in the "o"

    var star = null;
    step('Logo', function () {
        var size = 230, baseline = 1000, tracking = -40;
        function word(text, name) {
            return textLayer(comp, { text: text, font: BLACK, size: size, tracking: tracking, justify: 'left', x: 0, y: baseline, name: name });
        }
        // Measure where the second "o" sits (its middle is where the spark lands).
        var full = word('hueloop', 'tmp'), upToO = word('hueloo', 'tmp'), o = word('o', 'tmp');
        var rf = full.sourceRectAtTime(0, false), rb = upToO.sourceRectAtTime(0, false), ro = o.sourceRectAtTime(0, false);
        full.remove(); upToO.remove(); o.remove();
        var x0 = W / 2 - (rf.left + rf.width / 2);
        star = [x0 + rb.left + rb.width - ro.width / 2, baseline + ro.top + ro.height / 2];

        var white = word('hueloop', 'hueloop');
        tr(white, 'ADBE Position').setValue([x0, baseline]);
        var matte = word('hueloop', 'o (matte for the wheel)');
        tr(matte, 'ADBE Position').setValue([x0, baseline]);
        // The white word hides its second "o"; the matte shows only that "o".
        // hide: [[from, to], ...] character ranges. Per-character fill first (After Effects 24.3+),
        // else a text animator that sets those characters' opacity to 0.
        function hideChars(layer, hide) {
            try {
                var src = layer.property('ADBE Text Properties').property('ADBE Text Document');
                var doc = src.value;
                for (var i = 0; i < hide.length; i++) doc.characterRange(hide[i][0], hide[i][1]).applyFill = false;
                src.setValue(doc);
                return;
            } catch (e) {}
            for (var j = 0; j < hide.length; j++) {
                var a = layer.property('ADBE Text Properties').property('ADBE Text Animators').addProperty('ADBE Text Animator');
                a.name = 'Hide ' + hide[j][0] + '–' + hide[j][1];
                layer.property('ADBE Text Properties').property('ADBE Text Animators').property(a.propertyIndex).property('ADBE Text Animator Properties').addProperty('ADBE Text Opacity').setValue(0);
                var sel = layer.property('ADBE Text Properties').property('ADBE Text Animators').property(a.propertyIndex).property('ADBE Text Selectors').addProperty('ADBE Text Selector');
                var adv = sel.property('ADBE Text Range Advanced');
                adv.property('ADBE Text Range Units').setValue(2); // index
                adv.property('ADBE Text Range Type2').setValue(1); // characters
                sel.property('ADBE Text Index Start').setValue(hide[j][0]);
                sel.property('ADBE Text Index End').setValue(hide[j][1]);
            }
        }
        hideChars(white, [[5, 6]]);
        hideChars(matte, [[0, 5], [6, 7]]);

        var wheelItem = proj.importFile(new ImportOptions(fileHere('wheel.png')));
        wheelItem.parentFolder = footFolder;
        var wheel = comp.layers.add(wheelItem);
        wheel.name = 'Color wheel';
        tr(wheel, 'ADBE Position').setValue(star);
        tr(wheel, 'ADBE Scale').setValue([60, 60]);
        keys(tr(wheel, 'ADBE Rotate Z'), [[316, -300], [350, 0]], 'out');
        tr(wheel, 'ADBE Rotate Z').expression = 'value + time * 14;';
        matte.moveBefore(wheel);
        try {
            wheel.setTrackMatte(matte, TrackMatteType.ALPHA); // After Effects 2023+
            matte.enabled = false;
        } catch (e) {
            wheel.trackMatteType = TrackMatteType.ALPHA; // older: the matte is the layer above
        }

        var layers = [white, matte];
        for (var i = 0; i < layers.length; i++) {
            span(layers[i], 314, FRAMES);
            rise(layers[i], size, 316, 14, undefined, true);
            lineMasks(layers[i], size, 1);
        }
        span(wheel, 314, FRAMES);
        white.moveBefore(matte);

        var tag = textLayer(comp, { text: 'Backgrounds that come alive.', font: BOLD, size: 58, tracking: -30, y: 1110, ranges: [[17, 28, LAVENDER]] });
        span(tag, 334, FRAMES);
        rise(tag, 58, 336, 12);
        lineMasks(tag, 58, 1);
    });

    step('Follow for launch', function () {
        var pill = shapeLayer(comp, 'Follow for launch · button');
        var g = group(pill, 'Button');
        var r = contents(g).addProperty('ADBE Vector Shape - Rect');
        r.property('ADBE Vector Rect Size').setValue([560, 118]);
        r.property('ADBE Vector Rect Roundness').setValue(59);
        fill(g, INK);
        tr(pill, 'ADBE Position').setValue([540, 1260]);
        shadowFx(pill, 60);
        var label = textLayer(comp, { text: 'Follow for launch', font: BODY_SEMI, size: 44, color: NIGHT, x: 0, y: 16 });
        label.parent = pill;
        tr(label, 'ADBE Position').setValue([0, 16]);
        span(pill, 343, FRAMES);
        span(label, 343, FRAMES);
        keys(tr(pill, 'ADBE Scale'), [[343, [60, 60]], [352, [104, 104]], [357, [100, 100]]], 'out');
        keys(tr(pill, 'ADBE Opacity'), [[343, 0], [349, 100]], 'linear');

        var url = textLayer(comp, { text: 'hueloop.app', font: MONO, size: 34, color: [0.82, 0.8, 0.86], y: 1395 });
        span(url, 350, FRAMES);
        keys(tr(url, 'ADBE Opacity'), [[350, 0], [362, 100]], 'out');
    });

    step('Spark (landing)', function () {
        var s = spark(comp, 'Spark (lands in the o)', 305, FRAMES);
        var p = tr(s.star, 'ADBE Position');
        keys(p, [[306, [150, 2040]], [318, [300, 1300]], [329, star || [700, 900]]], 'out');
        keys(tr(s.star, 'ADBE Scale'), [[306, [0, 0]], [310, [150, 150]], [328, [110, 110]], [329, [100, 100]], [331, [330, 330]], [342, [100, 100]]], 'out');
        keys(tr(s.star, 'ADBE Rotate Z'), [[306, 0], [329, 360]], 'out');
        keys(tr(s.glow, 'ADBE Opacity'), [[306, 0], [310, 80], [329, 80], [331, 100], [342, 45]], 'out');

        var ring = shapeLayer(comp, 'Landing ring');
        var g = group(ring, 'Ring');
        ellipse(g, [10, 10]);
        groupPos(g).setValue(star || [700, 900]);
        stroke(g, [1, 1, 1], 5);
        blurFx(ring).setValue(4);
        span(ring, 329, 346);
        keys(contents(g).property('ADBE Vector Shape - Ellipse').property('ADBE Vector Ellipse Size'), [[329, [10, 10]], [345, [620, 620]]], 'out');
        keys(tr(ring, 'ADBE Opacity'), [[329, 100], [345, 0]], 'linear');
    });

    // ---- Finishing: flashes on the cuts, grain, music with beat markers

    step('Flashes', function () {
        var f = comp.layers.addSolid([1, 1, 1], 'Flash (on the cuts)', W, H, 1);
        f.blendingMode = BlendingMode.ADD;
        var hits = [[91, 85], [112, 45], [182, 40], [196, 28], [210, 28], [224, 28], [238, 28], [252, 55], [329, 80]];
        var list = [[0, 0]];
        for (var i = 0; i < hits.length; i++) list.push([hits[i][0] - 1, 0], [hits[i][0], hits[i][1]], [hits[i][0] + 6, 0]);
        keys(tr(f, 'ADBE Opacity'), list, 'linear');
    });

    step('Grain', function () {
        var g = comp.layers.addSolid([0.5, 0.5, 0.5], 'Grain', W, H, 1);
        g.adjustmentLayer = true;
        var n = g.property('ADBE Effect Parade').addProperty('ADBE Noise');
        n.property(1).setValue(4); // amount of noise (%)
        try { n.property(2).setValue(0); } catch (e) {} // no color noise
    });

    step('Music', function () {
        var wav = fileHere('hueloop-sneak-peek.wav');
        if (!wav.exists) throw new Error('hueloop-sneak-peek.wav is missing');
        var item = proj.importFile(new ImportOptions(wav));
        item.parentFolder = footFolder;
        var a = comp.layers.add(item);
        a.name = 'Music (a beat = 14 frames)';
        a.moveToEnd();
        for (var b = 0; b * 14 < FRAMES; b++) a.property('ADBE Marker').setValueAtTime(t(b * 14), new MarkerValue(b % 4 === 0 ? 'bar' : ''));
    });

    step('Render queue', function () {
        var item = proj.renderQueue.items.add(comp);
        var om = item.outputModule(1);
        try { om.applyTemplate('H.264 - Match Render Settings - 15 Mbps'); } catch (e) {}
        om.file = File(here.fsName + '/Hueloop Sneak Peek.mp4');
    });

    comp.openInViewer();
    step('Save', function () {
        proj.save(File(here.fsName + '/Hueloop Sneak Peek.aep'));
    });
    app.endUndoGroup();

    if (errors.length) alert('The sneak peek is built, with ' + errors.length + ' problem(s):\n\n' + errors.join('\n'));
    else alert('Hueloop Sneak Peek is built and saved.\n\nPress Render in the Render Queue (Hueloop Sneak Peek.mp4 goes next to the project).');
})();
