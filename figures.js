/* Pictures of a start and an end position for every move.
   Most moves have an illustration in img/ (made with an image generator): start on the left, end on the right.
   A move without one uses our own simple line drawing. In the drawings:
   side view unless the label says front or back. The tower is on the left and the board slopes down to the right. */
'use strict';
(function (root) {
  const n = (v) => Math.round(v * 10) / 10;
  const pts = (a) => a.map((p) => n(p[0]) + ',' + n(p[1])).join(' ');
  const line = (cls, ...a) => '<polyline class="' + cls + '" points="' + pts(a) + '"/>';
  const dot = (cls, p, r) => '<circle class="' + cls + '" cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="' + r + '"/>';
  const on = (x, up) => [x, 60 + (x - 20) * 0.3 - (up || 0)]; /* a point on (or above) the rails */
  const FLOOR = 122;

  /* ---------- equipment ---------- */
  function tgSide(o) {
    let s = line('eq', [6, FLOOR], [36, FLOOR]) + line('eq', [20, FLOOR], [20, 24]) + line('eq', [20, 112], on(112)) +
      line('eq', on(20), on(188)) + line('eq', on(188), [188, FLOOR]) + line('eq', [178, FLOOR], [196, FLOOR]) +
      line('board', on(o.board, 3), on(o.board + (o.len || 76), 3)) + dot('pulley', [24, 56], 3);
    if (o.stand) s += line('plate', on(181), [on(181)[0] + 10, on(181)[1] - 33]);
    if (o.wing) s += line('eq', on(36), [40, 57]) + dot('pad', [40, 57], 6);
    return s;
  }
  function tgFront() {
    return line('eq', [100, 8], [100, 70]) + line('eq', [72, 34], [128, 34]) + '<polygon class="boardfill" points="86,74 114,74 132,124 68,124"/>' +
      line('eq', [70, 70], [50, 126]) + line('eq', [130, 70], [150, 126]) + dot('pulley', [74, 36], 3) + dot('pulley', [126, 36], 3);
  }
  const floor = () => line('floor', [8, 114], [192, 114]);
  const chair = (x) => line('eq', [x, 90], [x + 28, 90]) + line('eq', [x + 3, 90], [x + 3, 114]) + line('eq', [x + 25, 90], [x + 25, 114]) + line('eq', [x, 90], [x, 62]);
  const box = (x) => '<rect class="boardfill" x="' + x + '" y="98" width="44" height="16"/>';
  const counter = () => line('eq', [150, 66], [184, 66]) + line('eq', [172, 66], [172, 114]);
  const bell = (p) => line('bell', [p[0] - 6, p[1]], [p[0] + 6, p[1]]) + dot('bellend', [p[0] - 7, p[1]], 4) + dot('bellend', [p[0] + 7, p[1]], 4);

  /* ---------- people ---------- */
  /* side: h head, s shoulder, p hip, k knee, f foot, e elbow, w hand. A 2 marks the far arm or leg. */
  function side(q, o) {
    let s = '';
    if (q.k2) s += line('far', q.p, q.k2, q.f2);
    if (q.e2) s += line('far', q.s, q.e2, q.w2);
    s += line('body', q.s, q.p) + line('body', q.p, q.k, q.f);
    if (q.t) s += line('body', q.f, q.t); /* the foot, for calf raises */
    s += dot('head', q.h, 8);
    if (o.cable) s += line('cable', [24, 56], q.w);
    s += line('arm', q.s, q.e, q.w) + dot('hand', q.w, 3.5);
    if (o.bells) s += bell(q.w);
    return s;
  }
  /* front: h head, c chest, p hips, le lw re rw arms, lk lf rk rf legs */
  function front(q, o) {
    const ls = [q.c[0] - 13, q.c[1]], rs = [q.c[0] + 13, q.c[1]];
    let s = line('body', q.c, q.p) + line('body', ls, rs) + line('body', q.p, q.lk, q.lf) + line('body', q.p, q.rk, q.rf) + dot('head', q.h, 9);
    if (o.cable === 'both') s += line('cable', [74, 36], q.lw) + line('cable', [126, 36], q.rw);
    if (o.cable === 'one') s += line('cable', [74, 36], q.lw);
    s += line('arm', ls, q.le, q.lw) + line('arm', rs, q.re, q.rw) + dot('hand', q.lw, 3.5) + dot('hand', q.rw, 3.5);
    if (o.bells) s += bell(q.lw) + bell(q.rw);
    return s;
  }

  const F = {};
  const P = (h, s, p, k, f, e, w, more) => Object.assign({ h, s, p, k, f, e, w }, more || {});
  const Q = (h, c, p, lk, lf, rk, rf, le, lw, re, rw) => ({ h, c, p, lk, lf, rk, rf, le, lw, re, rw });

  /* A move: two poses, the scene, and a short word under each picture. */
  function tg(ids, a, b, o, caps) { ids.forEach((id) => { F[id] = { a, b, o: Object.assign({ type: 'tg' }, o), caps }; }); }
  function tgf(id, a, b, o, caps, view) { F[id] = { a, b, o: Object.assign({ type: 'tgf' }, o), caps, view }; }
  function fl(id, a, b, o, caps) { F[id] = { a, b, o: Object.assign({ type: 'floor' }, o || {}), caps }; }
  function flf(id, a, b, o, caps) { F[id] = { a, b, o: Object.assign({ type: 'floorf' }, o || {}), caps, view: 'Seen from the front' }; }

  /* ----- seated, back to the tower ----- */
  const sit = (e, w) => P([62, 21], [63, 36], [72, 66], [96, 50], on(110, 9), e, w);
  tg(['press_wide'], sit([50, 52], [70, 48]), sit([81, 41], [98, 40]), { board: 54, cable: true }, ['Hands by chest', 'Press forward']);
  tg(['press_seated'], sit([52, 54], [72, 52]), sit([82, 45], [99, 47]), { board: 54, cable: true }, ['Hands by chest', 'Press forward']);
  const long = (e, w) => P([64, 21], [65, 36], [72, 66], on(102, 10), on(130, 10), e, w);
  tg(['oh_press'], long([68, 55], [77, 39]), long([76, 22], [80, 6]), { board: 56, len: 84, cable: true }, ['Hands by shoulders', 'Press up']);

  /* ----- facing the tower ----- */
  const row = (e, w) => P([91, 23], [93, 38], [92, 71], [64, 78], [48, 117], e, w);
  tg(['cross_row'], row([76, 50], [59, 58]), row([105, 56], [88, 59]), { board: 70, cable: true }, ['Arms long, cables crossed', 'Elbows back']);
  tg(['curl'], row([82, 55], [64, 60]), row([82, 57], [75, 38]), { board: 70, cable: true }, ['Arms long', 'Curl up']);
  const kneel = (e, w) => P([93, 21], [96, 36], [104, 65], on(83, 10), on(114, 10), e, w);
  tg(['kneel_row'], kneel([80, 47], [63, 55]), kneel([110, 54], [92, 55]), { board: 68, cable: true }, ['Arms long', 'Elbows past ribs']);
  const tall = (e, w) => P([96, 9], [98, 23], [101, 50], on(102, 10), on(128, 10), e, w);
  tg(['high_kneel_row'], tall([83, 36], [68, 47]), tall([114, 40], [97, 43]), { board: 82, cable: true }, ['Kneel tall', 'Elbows back']);

  /* ----- wing bar, feet at the tower ----- */
  tg(['leg_curl'],
    P([108, 28], [106, 43], [97, 74], [68, 68], [42, 57], [114, 62], on(116, 7), { k2: [70, 72], f2: [42, 61] }),
    P([80, 18], [79, 33], [70, 65], [54, 40], [42, 57], [88, 53], on(90, 7), { k2: [58, 44], f2: [42, 61] }),
    { board: 62, wing: true }, ['Legs long', 'Bend knees']);

  /* ----- lying back, head to the tower ----- */
  const lieArms = (x) => ({ e: on(x + 16, 6), w: on(x + 32, 5) });
  const squat = (x, knee, extra) => { const a = lieArms(x); return P(on(x - 14, 13), on(x, 10), on(x + 36, 10), knee, [184, 95], a.e, a.w, extra); };
  tg(['squat', 'easy_squats'], squat(94, [156, 89]), squat(114, [158, 66]), { board: 70, stand: true }, ['Legs nearly straight', 'Bend knees']);
  const sq1 = squat(94, [156, 89], { k2: [150, 62], f2: [176, 52] });
  const sq2 = squat(114, [158, 66], { k2: [166, 62], f2: [182, 42] });
  F.squat_one = { a: sq1, b: sq2, o: { type: 'tg', board: 70, stand: true }, caps: ['One foot on stand', 'Bend that knee'] };
  tg(['calf_tg'],
    P(on(78, 13), on(92, 10), on(128, 10), [155, 89], [182, 100], on(108, 6), on(124, 5), { t: [186, 89] }),
    P(on(70, 13), on(84, 10), on(120, 10), [147, 86], [174, 93], on(100, 6), on(116, 5), { t: [185, 89] }),
    { board: 66, stand: true }, ['Heels back', 'Raise heels']);
  const bent = (e, w, lift) => P(lift ? [76, 47] : on(68, 13), lift ? [87, 58] : on(82, 10), on(116, 10), [135, 57], on(146, 9), e, w);
  tg(['pullover'], bent([64, 55], [46, 44]), bent([98, 62], [114, 68]), { board: 62, len: 90, cable: true }, ['Arms over head', 'Sweep to hips']);
  tg(['pull_crunch'], bent([64, 55], [46, 44]), bent([101, 62], [118, 70], true), { board: 62, len: 90, cable: true }, ['Arms over head', 'Curl up, arms down']);
  const down = (e, w) => P(on(76, 13), on(90, 10), on(126, 10), [150, 62], [183, 93], e, w);
  tg(['pulldown'], down([68, 55], [50, 45]), down([104, 62], [90, 50]), { board: 68, cable: true, stand: true }, ['Arms over head', 'Pull to upper chest']);

  /* ----- hands on the board or the low end ----- */
  tg(['pushup_board'],
    P([90, 36], [103, 45], [136, 73], [155, 90], [176, 118], [99, 61], on(96, 7)),
    P([88, 56], [101, 63], [137, 86], [156, 100], [176, 118], [122, 65], on(96, 7)),
    { board: 60 }, ['Arms straight', 'Lower chest']);
  F.hip_ext = {
    a: P([179, 79], [166, 80], [139, 68], on(134, 9), on(108, 9), [171, 99], [175, 118]),
    b: P([177, 81], [164, 82], [124, 74], on(94, 9), on(68, 9), [170, 100], [175, 118]),
    o: { type: 'tg', board: 92, len: 56 }, caps: ['Knees under hips', 'Push legs back'],
  };
  F.hip_ext.o2 = { board: 56 };

  /* ----- front and back views on the Total Gym ----- */
  const seatF = (le, lw, re, rw) => Q([100, 42], [100, 58], [100, 90], [80, 88], [86, 114], [120, 88], [114, 114], le, lw, re, rw);
  const flatF = (le, lw, re, rw) => Q([100, 42], [100, 58], [100, 90], [92, 104], [90, 120], [108, 104], [110, 120], le, lw, re, rw);
  tgf('fly', seatF([82, 68], [95, 66], [118, 68], [105, 66]), seatF([66, 62], [46, 62], [134, 62], [154, 62]), { cable: 'both' }, ['Arms in front', 'Open wide'], 'Seen from the front');
  tgf('fly_incline', seatF([66, 62], [46, 62], [134, 62], [154, 62]), seatF([80, 46], [94, 28], [120, 46], [106, 28]), { cable: 'both' }, ['Arms wide', 'Sweep up and together'], 'Seen from the front');
  tgf('hug', flatF([64, 62], [46, 60], [136, 62], [154, 60]), flatF([74, 72], [95, 68], [126, 72], [105, 68]), { cable: 'both' }, ['Arms wide', 'Hug together'], 'Seen from the front');
  const knF = (le, lw, re, rw) => Q([100, 40], [100, 56], [100, 88], [88, 104], [96, 94], [112, 104], [104, 94], le, lw, re, rw);
  tgf('rev_fly', knF([80, 68], [90, 76], [120, 68], [110, 76]), knF([66, 58], [46, 52], [134, 58], [154, 52]), { cable: 'both' }, ['Arms in front', 'Sweep out'], 'Seen from the back');
  tgf('torso_rot', knF([72, 70], [66, 78], [90, 78], [68, 80]), knF([110, 78], [132, 80], [128, 70], [134, 78]), { cable: 'one' }, ['Hands to one side', 'Turn to the other'], 'Seen from the front');

  /* ----- floor, chair, step, wall ----- */
  const lie = (e, w, more) => P([40, 104], [57, 106], [100, 107], [122, 80], [136, 112], e, w, more);
  fl('db_press', lie([58, 85], [58, 66]), lie([74, 111], [74, 90]), { bells: true }, ['Press up', 'Upper arms to floor']);
  const lieF = (le, lw, re, rw) => Q([100, 88], [100, 104], [100, 108], [86, 108], [80, 113], [114, 108], [120, 113], le, lw, re, rw);
  flf('db_fly', lieF([86, 76], [95, 52], [114, 76], [105, 52]), lieF([62, 108], [42, 90], [138, 108], [158, 90]), { bells: true }, ['Over chest', 'Open wide']);
  F.db_fly.view = 'Lying, seen from the feet';
  const rowDb = (e, w) => P([52, 56], [68, 60], [112, 64], [118, 90], [116, 112], e, w, { k2: [100, 90], f2: [94, 112], e2: [62, 76], w2: [60, 89] });
  fl('db_row', rowDb([74, 80], [74, 100]), rowDb([92, 52], [86, 72]), { bells: true, chair: 34 }, ['Arm long', 'Pull to hip']);
  const sitF = (le, lw, re, rw) => Q([100, 52], [100, 66], [100, 88], [82, 92], [82, 112], [118, 92], [118, 112], le, lw, re, rw);
  flf('db_rev_fly', sitF([84, 86], [90, 102], [116, 86], [110, 102]), sitF([66, 66], [46, 62], [134, 66], [154, 62]), { bells: true }, ['Lean forward', 'Lift to the sides']);
  const stand = (e, w, more) => P([100, 22], [100, 38], [100, 72], [100, 93], [102, 113], e, w, more);
  fl('db_curl', stand([101, 57], [106, 75]), stand([101, 57], [116, 44]), { bells: true }, ['Arms long', 'Curl up']);
  const seatDb = (e, w) => P([92, 30], [93, 45], [94, 84], [122, 84], [122, 113], e, w);
  fl('db_ohp', seatDb([104, 57], [108, 40]), seatDb([102, 25], [104, 9]), { bells: true, chair: 76 }, ['By shoulders', 'Press up']);
  fl('db_goblet', stand([112, 52], [112, 42]), P([106, 45], [101, 59], [82, 87], [112, 89], [102, 113], [116, 75], [118, 60]), { bells: true }, ['Weight at chest', 'Sit back and down']);
  fl('db_rdl', stand([102, 56], [106, 74]), P([134, 52], [119, 57], [84, 70], [99, 91], [101, 113], [118, 76], [117, 96]), { bells: true }, ['Stand tall', 'Hips back']);
  fl('db_lunge', stand([101, 56], [103, 74]), P([98, 30], [98, 46], [96, 80], [116, 90], [114, 113], [99, 64], [101, 82], { k2: [78, 107], f2: [56, 111] }), { bells: true }, ['Stand', 'Step back and lower']);
  fl('db_stepup', P([96, 22], [96, 38], [96, 70], [96, 92], [94, 113], [97, 56], [99, 74], { k2: [120, 72], f2: [126, 98] }),
    P([128, 8], [128, 24], [128, 56], [128, 77], [130, 98], [129, 42], [131, 60], { k2: [134, 77], f2: [142, 98] }), { bells: true, box: 110 }, ['One foot on step', 'Stand tall on step']);
  fl('db_calf', stand([101, 56], [104, 74], { t: [112, 113] }), P([101, 14], [101, 30], [101, 64], [101, 85], [103, 105], [102, 48], [105, 66], { t: [112, 113] }), { bells: true }, ['Heels down', 'Heels up']);
  fl('bridge', lie([74, 110], [92, 111]), P([40, 104], [57, 106], [96, 86], [122, 78], [136, 112], [74, 110], [92, 111]), {}, ['Hips down', 'Lift hips']);
  fl('bridge_one', lie([74, 110], [92, 111], { k2: [118, 66], f2: [148, 56] }), P([40, 104], [57, 106], [96, 86], [122, 78], [136, 112], [74, 110], [92, 111], { k2: [116, 56], f2: [144, 38] }), {}, ['One leg up', 'Lift hips']);
  const onSide = (k, f) => P([42, 94], [58, 102], [102, 106], k, f, [62, 112], [80, 112], { k2: [130, 110], f2: [160, 111] });
  fl('side_leg', onSide([131, 103], [160, 103]), onSide([128, 84], [153, 66]), {}, ['Legs together', 'Lift top leg']);
  fl('sit_stand', P([92, 36], [94, 50], [94, 85], [122, 85], [122, 113], [106, 64], [118, 64]), P([120, 20], [118, 36], [118, 70], [122, 92], [122, 113], [128, 52], [140, 52]), { chair: 76 }, ['Sit', 'Stand up']);
  fl('pushup_floor', P([134, 40], [123, 52], [95, 81], [78, 97], [60, 113], [138, 66], [153, 63]), P([150, 50], [138, 61], [104, 85], [83, 99], [60, 113], [132, 80], [153, 63]), { counter: true }, ['Arms straight', 'Lower to the edge']);
  const bug = (e, w, k, f, more) => P([52, 102], [70, 106], [112, 107], k, f, e, w, more);
  fl('dead_bug', bug([70, 90], [70, 73], [112, 80], [138, 80], { k2: [116, 82], f2: [142, 84], e2: [76, 90], w2: [78, 73] }),
    bug([54, 96], [36, 92], [112, 80], [138, 80], { k2: [136, 98], f2: [162, 100], e2: [76, 90], w2: [78, 73] }), {}, ['Arms and knees up', 'Reach arm and far leg']);
  const dog = (e, w, k2, f2) => P([56, 66], [72, 76], [116, 78], [116, 111], [142, 111], [72, 94], [72, 112], { k2, f2, e2: e, w2: w });
  fl('bird_dog', dog([64, 94], [64, 112], [110, 109], [138, 109]), dog([48, 72], [24, 68], [142, 78], [170, 76]), {}, ['Hands and knees', 'Reach arm and far leg']);
  fl('crunch', lie([62, 94], [76, 98]), P([48, 80], [62, 93], [100, 107], [122, 80], [136, 112], [72, 82], [86, 88]), {}, ['Lie back', 'Lift shoulders']);

  /* ----- cardio ----- */
  const step = (kf, ff, kb, fb, e, w, e2, w2) => P([102, 20], [101, 36], [99, 70], kf, ff, e, w, { k2: kb, f2: fb, e2, w2 });
  fl('walk', step([114, 90], [124, 113], [90, 92], [74, 112], [92, 54], [86, 70], [112, 52], [122, 66]), step([92, 92], [80, 112], [112, 90], [122, 113], [112, 52], [122, 66], [92, 54], [86, 70]), {}, ['Step', 'Next step']);
  fl('march', step([122, 72], [118, 96], [99, 92], [99, 113], [90, 52], [88, 68], [114, 50], [126, 40]), step([99, 92], [99, 113], [122, 72], [118, 96], [114, 50], [126, 40], [90, 52], [88, 68]), {}, ['One knee up', 'Other knee up']);
  fl('punch', step([120, 74], [116, 98], [99, 92], [99, 113], [118, 42], [138, 40], [104, 54], [116, 46]), step([99, 92], [99, 113], [120, 74], [116, 98], [104, 54], [116, 46], [118, 42], [138, 40]), {}, ['Punch and knee', 'Other arm']);
  fl('step_cardio', P([96, 22], [96, 38], [96, 70], [96, 92], [94, 113], [88, 54], [88, 72], { k2: [120, 72], f2: [126, 98] }),
    P([128, 8], [128, 24], [128, 56], [128, 77], [130, 98], [120, 40], [122, 58], { k2: [134, 77], f2: [142, 98] }), { box: 110 }, ['Step up', 'Stand, then step down']);
  const up = (lf, rf, le, lw, re, rw) => Q([100, 24], [100, 42], [100, 72], [(100 + lf[0]) / 2, 92], lf, [(100 + rf[0]) / 2, 92], rf, le, lw, re, rw);
  flf('side_step', up([92, 113], [108, 113], [82, 58], [80, 76], [118, 58], [120, 76]), up([66, 113], [112, 113], [72, 38], [60, 16], [128, 38], [140, 16]), {}, ['Feet together', 'Step out, reach']);

  function frame(id, which) {
    const d = F[id];
    const q = d[which];
    const o = which === 'b' && d.o2 ? Object.assign({}, d.o, d.o2) : d.o;
    let s;
    if (o.type === 'tg') {
      /* the board follows the person in moves where the board travels */
      let board = o.board;
      if (which === 'b' && !d.o2 && (id === 'squat' || id === 'easy_squats' || id === 'squat_one')) board += 20;
      if (which === 'b' && id === 'calf_tg') board -= 8;
      if (which === 'b' && id === 'leg_curl') board -= 27;
      s = tgSide(Object.assign({}, o, { board })) + side(q, o);
    } else if (o.type === 'tgf') s = tgFront() + front(q, o);
    else {
      s = floor() + (o.chair ? chair(o.chair) : '') + (o.box ? box(o.box) : '') + (o.counter ? counter() : '');
      s += o.type === 'floorf' ? front(q, o) : side(q, o);
    }
    return s;
  }

  /* Moves with an illustration, with its width and height. sw.js keeps the same list for offline use. */
  const IMAGES = {
    bird_dog: [900, 233], bridge: [900, 178], bridge_one: [900, 268], cross_row: [900, 381],
    crunch: [900, 185], curl: [900, 381], db_calf: [900, 563], db_curl: [900, 563],
    db_goblet: [900, 563], db_lunge: [900, 480], db_ohp: [900, 563],
    db_press: [900, 267], db_rdl: [900, 563], db_rev_fly: [900, 563], db_row: [900, 556],
    db_stepup: [900, 563], dead_bug: [900, 224], easy_squats: [900, 360], fly: [900, 563],
    fly_incline: [900, 563], high_kneel_row: [900, 425], kneel_row: [900, 411], leg_curl: [900, 376],
    oh_press: [900, 455], press_seated: [900, 410], press_wide: [900, 410], pull_crunch: [900, 368],
    pulldown: [900, 368], pullover: [900, 368], punch: [900, 563],
    pushup_floor: [900, 375], rev_fly: [900, 517], side_leg: [900, 152], side_step: [900, 548],
    sit_stand: [900, 563], squat: [900, 362], squat_one: [900, 355], step_cardio: [900, 563],
    walk: [900, 563],
  };

  /* The two pictures of a move. Words and labels are plain HTML so they stay readable when small.
     big: show the start and the end one above the other. */
  function picture(id, name, big) {
    const d = F[id];
    if (!d) return '';
    const view = d.view ? '<p class="view">' + d.view + '</p>' : '';
    const label = (i) => (i ? 'End' : 'Start') + ': ' + d.caps[i];
    const size = IMAGES[id];
    if (size) {
      const alt = name.replace(/"/g, '') + '. ';
      const img = (text) => '<img src="img/' + id + '.webp" width="' + size[0] + '" height="' + size[1] + '" alt="' + text + '" decoding="async">';
      /* the illustration has its own camera angle, so the note about the drawing's view is left out */
      if (big) return '<div class="figs">' + [0, 1].map((i) => '<figure class="art"><div class="half' + (i ? ' end' : '') + '">' + img(alt + label(i)) + '</div><figcaption>' + label(i) + '</figcaption></figure>').join('') + '</div>';
      return '<figure class="art whole">' + img(alt + label(0) + '. ' + label(1)) + '<figcaption><span>' + label(0) + '</span><span>' + label(1) + '</span></figcaption></figure>';
    }
    return '<div class="figs">' + ['a', 'b'].map((w, i) => {
      const t = label(i);
      return '<figure><svg class="fig" viewBox="0 0 200 130" role="img" aria-label="' + name.replace(/"/g, '') + '. ' + t + '">' + frame(id, w) + '</svg><figcaption>' + t + '</figcaption></figure>';
    }).join('') + '</div>' + view;
  }

  root.HG = root.HG || {};
  Object.assign(root.HG, { FIGURES: F, IMAGES, picture });
})(typeof window !== 'undefined' ? window : globalThis);
