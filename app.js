/* Screens. Data stays in this browser (localStorage). No network calls. */
'use strict';
(function () {
  const HG = window.HG;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  let data = load();
  let view = 'today';
  let viewSession = null; /* id of an old workout on screen */
  let chart = { move: '', metric: '', table: false };
  const undoStack = { him: [], her: [] };
  let rest = null;       /* { end, total } */
  let running = null;    /* timed set: { who, sid, e, s, start, goal } */
  let doneAt = 0;
  let pendingRestore = null;
  let saveFailed = false;
  let shownDate = '';
  let lastRedraw = null; /* where the last tap that redrew the screen was */

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(HG.KEY); } catch (e) { return HG.blank(); }
    if (!raw) return HG.blank();
    try { return HG.validate(JSON.parse(raw)); } catch (e) {
      try { localStorage.setItem(HG.KEY + '-damaged', raw); } catch (x) { /* storage full */ }
      return HG.blank();
    }
  }
  function save() {
    try { localStorage.setItem(HG.KEY, JSON.stringify(data)); saveFailed = false; }
    catch (e) { saveFailed = true; toast(''); }
  }
  const who = () => data.tab;
  const me = () => data.people[data.tab];
  const label = (w) => data.people[w].name || (w === 'him' ? 'Him' : 'Her');

  /* ---------- messages, undo ---------- */
  let toastTimer = 0;
  function toast(text, undo) {
    const t = $('#toast');
    if (saveFailed) text = 'This phone could not save. Free some space, then save a backup.';
    t.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button type="button" data-act="undo">Undo</button>' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
  }
  function remember() {
    const st = undoStack[who()];
    st.push(HG.clone(me()));
    if (st.length > 30) st.shift();
  }
  function undo() {
    const prev = undoStack[who()].pop();
    if (!prev) return toast('Nothing to undo.');
    prev.name = me().name;
    data.people[who()] = prev;
    running = null; stopRest();
    if (viewSession && !prev.sessions.some((s) => s.id === viewSession)) viewSession = null;
    save(); closeSheet(); render(); toast('Undone.');
  }

  /* ---------- sheet (pop-up panel) ---------- */
  function openSheet(title, html) {
    const s = $('#sheet');
    $('#sheet-title').textContent = title;
    $('#sheet-body').innerHTML = html;
    s.hidden = false;
    document.body.classList.add('locked');
    $('#sheet-close').focus();
  }
  function closeSheet() { $('#sheet').hidden = true; document.body.classList.remove('locked'); }

  /* ---------- rest timer ---------- */
  function startRest(sec) { rest = { end: Date.now() + sec * 1000 }; tick(); }
  function stopRest() { rest = null; $('#rest').hidden = true; document.body.classList.remove('resting'); }
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function tick() {
    if (rest) {
      const left = Math.ceil((rest.end - Date.now()) / 1000);
      $('#rest').hidden = false;
      document.body.classList.add('resting');
      $('#rest-time').textContent = left > 0 ? 'Rest ' + mmss(left) : 'Rest done. Go.';
      if (left <= 0 && !rest.rang) { rest.rang = true; buzz(); }
      if (left < -8) stopRest();
    }
    if (running) {
      const passed = Math.floor((Date.now() - running.start) / 1000);
      const left = running.goal - passed;
      const el = $('#run-left');
      if (el) el.textContent = mmss(Math.max(0, left)) + ' left';
      if (left <= 0) {
        const r = running; running = null; buzz();
        if (me().active && me().active.id === r.sid) { if (viewSession) closeSheet(); /* its set numbers belong to the old workout */ viewSession = null; view = 'today'; finishSet(r.e, r.s); }
      }
    }
  }
  setInterval(tick, 250);
  function buzz() { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }

  /* ---------- the current workout on screen ---------- */
  function session() {
    if (viewSession) return me().sessions.find((s) => s.id === viewSession) || null;
    return me().active;
  }

  const FIELD = { level: 'Level', added: 'Added lb', weight: 'Weight lb', reps: 'Reps', sec: 'Seconds' };
  const STEP = { level: 1, added: 5, weight: 2.5, reps: 1, sec: 15 };
  function setText(move, v) {
    return HG.fields(move).map((f) => {
      const x = v[f] === '' || v[f] === undefined ? '–' : v[f];
      if (f === 'level') return 'Level ' + x;
      if (f === 'added') return '+' + x + ' lb';
      if (f === 'weight') return x + ' lb';
      return x + (f === 'sec' ? ' sec' : ' reps');
    }).join(' · ');
  }
  function target(e) {
    const m = HG.MOVES[e.move];
    const u = m.unit === 'sec' ? 'sec' : 'reps';
    return e.sets.length + (e.sets.length === 1 ? ' set of ' : ' sets of ') + (e.lo === e.hi ? e.lo : e.lo + '–' + e.hi) + ' ' + u;
  }

  function lastText(move, sets) {
    const lines = sets.map((v) => esc(setText(move, v)));
    return lines.length > 1 && lines.every((l) => l === lines[0]) ? lines.length + ' sets of ' + lines[0] : lines.join('<br>');
  }

  function videoLink(m) {
    return m.video ? '<a class="btn wide video" href="' + esc(m.video) + '" target="_blank" rel="noopener noreferrer">▶ Watch video</a>' : '';
  }

  function setRow(e, ei, s, si, isNext) {
    const move = HG.MOVES[e.move];
    const at = 'data-e="' + ei + '" data-s="' + si + '"';
    if (s.done) {
      return '<button type="button" class="set done" data-act="edit" ' + at + '><span class="n">' + (si + 1) + '</span><span class="val">' + esc(setText(move, s.v)) + '</span><span class="ok" aria-label="done, tap to change">✓</span></button>';
    }
    const isRun = running && running.sid === session().id && running.e === ei && running.s === si;
    const cells = HG.fields(move).map((f) => {
      const inp = '<input type="text" inputmode="' + (f === 'weight' || f === 'added' ? 'decimal' : 'numeric') + '" data-f="' + f + '" ' + at + ' value="' + esc(s.v[f]) + '" aria-label="' + FIELD[f] + ', set ' + (si + 1) + '" autocomplete="off">';
      const steps = isNext ? '<span class="steps"><button type="button" data-act="step" data-d="-1" data-f="' + f + '" ' + at + ' aria-label="less ' + FIELD[f] + '">−</button><button type="button" data-act="step" data-d="1" data-f="' + f + '" ' + at + ' aria-label="more ' + FIELD[f] + '">+</button></span>' : '';
      return '<span class="cell"><span class="lab">' + FIELD[f] + '</span>' + inp + steps + '</span>';
    }).join('');
    let timer = '';
    if (move.unit === 'sec' && !viewSession) {
      timer = isRun ? '<button type="button" class="btn wide" data-act="stop-run">Stop · <span id="run-left"></span></button>'
        : (isNext ? '<button type="button" class="btn wide" data-act="run" ' + at + '>▶ Start timer</button>' : '');
    }
    return '<div class="set' + (isNext ? ' next' : '') + '"><span class="n">' + (si + 1) + '</span><div class="cells c' + HG.fields(move).length + '">' + cells + '</div>' +
      '<button type="button" class="check" data-act="done" ' + at + ' aria-label="Finish set ' + (si + 1) + '">Done</button>' + timer + '<p class="err" role="alert" hidden></p></div>';
  }

  function entryCard(e, ei) {
    const move = HG.MOVES[e.move];
    const last = HG.lastEntry(me(), e.move);
    const next = e.sets.findIndex((s) => !s.done);
    const tip = viewSession || session().week === 1 ? '' : HG.suggestion(me(), e.move, e.hi, data.maxLevel);
    const tags = (move.role === 'cardio' ? '' : '') + (move.need ? '<span class="tag">Uses ' + esc(move.need) + '</span>' : '') + (move.kind === 'tg' ? '<span class="tag">Total Gym</span>' : '');
    return '<section class="card move" data-move="' + e.move + '" id="m' + ei + '"><h3>' + esc(move.name) + '</h3><p class="sub">' + esc(target(e)) + ' ' + tags + '</p>' +
      (last && !viewSession ? '<p class="last">Last time: ' + lastText(move, last.sets) + '</p>' : '') +
      (tip ? '<p class="tip">' + esc(tip) + '</p>' : '') +
      '<button type="button" class="pic" data-act="how" data-e="' + ei + '" aria-label="How to: ' + esc(move.name) + '">' + HG.picture(e.move, move.name) + '</button>' + videoLink(move) +
      '<div class="sets">' + e.sets.map((s, si) => setRow(e, ei, s, si, si === next)).join('') + '</div>' +
      '<div class="row"><button type="button" class="btn" data-act="how" data-e="' + ei + '">How to</button>' +
      (viewSession ? '' : '<button type="button" class="btn" data-act="swap" data-e="' + ei + '">Swap</button>') +
      '<button type="button" class="btn" data-act="add" data-e="' + ei + '">+ Set</button>' +
      '<button type="button" class="btn" data-act="remove" data-e="' + ei + '">− Set</button></div></section>';
  }

  function checklist(kind, title, items, ticked) {
    return '<section class="card"><h3>' + title + '</h3><ul class="checks">' + items.map(([t, d], i) =>
      '<li><button type="button" data-act="tick" data-k="' + kind + '" data-i="' + i + '" aria-pressed="' + ticked.includes(i) + '"><span class="box">' + (ticked.includes(i) ? '✓' : '') + '</span><span><b>' + esc(t) + '</b><small>' + esc(d) + '</small></span></button></li>').join('') + '</ul></section>';
  }

  function sessionScreen(s) {
    const plan = HG.planFor(who(), s.day, s.week);
    const all = s.entries.reduce((n, e) => n + e.sets.length, 0);
    const done = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
    const old = !!viewSession;
    return '<div class="head"><h2>' + esc(plan.name) + '</h2><p class="sub">' + (old ? niceDate(s.date) : 'Week ' + s.week + ' of 6') + ' · ' + done + ' of ' + all + ' sets done</p>' +
      '<div class="row">' + (old ? '<button type="button" class="btn" data-act="back">‹ Back</button>' : '') + '<button type="button" class="btn" data-act="undo">↶ Undo</button></div></div>' +
      '<p class="hint">Moderate effort. Stop with 2 or 3 reps left. Keep breathing.</p>' +
      (old ? '' : checklist('warm', 'Warm-up', HG.WARM, s.warm)) +
      s.entries.map((e, i) => (e.role === 'cardio' && (i === 0 || s.entries[i - 1].role !== 'cardio') ? '<h2 class="part">Cardio · talk test: you can still speak in sentences</h2>' : '') + entryCard(e, i)).join('') +
      (old ? '<button type="button" class="btn danger wide" data-act="delete">Delete this workout</button>'
        : checklist('cool', 'Cool-down', HG.COOL, s.cool) +
          '<button type="button" class="btn primary wide" data-act="finish">Finish workout</button><button type="button" class="btn quiet wide" data-act="discard">Throw this workout away</button>');
  }

  function installCard() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone || data.seenInstall) return '';
    return '<section class="card warn"><h3>Add to your home screen</h3><p>' + INSTALL + '</p><button type="button" class="btn" data-act="install-ok">OK, hide this</button></section>';
  }
  const INSTALL = 'iPhone: tap the Share button in Safari, then “Add to Home Screen”. Android: open the browser menu, then “Add to Home screen”. Do this because Safari can delete site data after 7 days without use. Save a backup now and then too. On an iPhone, add it before your first workout: the home screen icon does not see workouts saved in Safari.';

  function todayScreen() {
    if (me().active) return sessionScreen(me().active);
    const p = HG.progWeek(me());
    const next = HG.nextDay(me());
    const plan = HG.planFor(who(), next, p.week);
    const today = HG.localDate(new Date());
    const did = HG.doneSessions(me()).filter((s) => s.date === today);
    const st = HG.streak(me(), new Date());
    return (did.length ? '<section class="card good"><h3>Done today ✓</h3><p>Rest and drink water. The next one is below.</p><button type="button" class="btn" data-act="open" data-id="' + did[did.length - 1].id + '">See today’s workout</button></section>' : '') +
      (p.complete ? '<section class="card good"><h3>6 weeks done ✓</h3><p>Week 6 repeats. You can also start again at week 1. Your history stays.</p><button type="button" class="btn" data-act="restart">Start again at week 1</button></section>' : '') +
      '<section class="card hero"><p class="sub">' + (did.length ? 'Next workout' : 'Today') + ' · Week ' + p.week + ' of 6' + (p.week === 1 ? ' (easy week)' : '') + '</p><h2>' + esc(plan.name) + '</h2>' +
      '<p>About ' + HG.minutes(who(), next, p.week) + ' minutes, with warm-up and cool-down.</p><ul class="list">' +
      plan.moves.map((m) => '<li>' + esc(HG.MOVES[m.id].name) + '<small>' + (m.role === 'cardio' ? m.sets + ' × ' + mmss(m.lo) : m.sets + ' × ' + (m.lo === m.hi ? m.lo : m.lo + '–' + m.hi)) + '</small></li>').join('') +
      '</ul><button type="button" class="btn primary wide" data-act="start" data-day="' + next + '">Start workout</button></section>' + installCard() +
      '<section class="card"><h3>Or pick a different day</h3>' + HG.PLAN[who()].days.filter((d) => d.id !== next).map((d) =>
        '<button type="button" class="btn wide" data-act="start" data-day="' + d.id + '">' + esc(d.name) + ' · ' + HG.minutes(who(), d.id, p.week) + ' min</button>').join('') + '</section>' +
      '<p class="hint">Streak: ' + st.weeks + (st.weeks === 1 ? ' week' : ' weeks') + '. This week: ' + st.thisWeek + ' of 3.</p>';
  }

  const niceDate = (d) => HG.parseDate(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  function weekScreen() {
    if (viewSession && session()) return sessionScreen(session());
    const done = HG.doneSessions(me());
    const now = new Date();
    const start = HG.weekStart(now);
    const st = HG.streak(me(), now);
    const cells = DOW.map((n, i) => {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const key = HG.localDate(d);
      const hit = done.filter((s) => s.date === key);
      const cls = 'day' + (key === HG.localDate(now) ? ' today' : '') + (hit.length ? ' hit' : '');
      const inner = '<span>' + n + '</span><b>' + d.getDate() + '</b><i>' + (hit.length ? hit.map((s) => s.day).join(' ') : '·') + '</i>';
      return hit.length ? '<button type="button" class="' + cls + '" data-act="open" data-id="' + hit[hit.length - 1].id + '" aria-label="' + n + ', workout done">' + inner + '</button>' : '<div class="' + cls + '">' + inner + '</div>';
    }).join('');
    const p = HG.progWeek(me());
    const core = done.filter((s) => s.day !== 'D').length - (me().base || 0);
    const left = HG.daysLeft(me()), inWeek = p.core % 3;
    const rows = [1, 2, 3, 4, 5, 6].map((w) => '<li class="' + (w === p.week ? 'now' : '') + '"><span>Week ' + w + (w === 1 ? ' (easy)' : '') + '</span><span>' +
      ['A', 'B', 'C'].map((d, i) => { const on = (w - 1) * 3 + i < core; return '<i class="dot' + (on ? ' on' : '') + '">' + (on ? '✓' : (w === p.week && i >= inWeek ? left[i - inWeek] : d)) + '</i>'; }).join('') + '</span></li>').join('');
    return '<section class="card"><h2>This week</h2><div class="week">' + cells + '</div><p>Streak: <b>' + st.weeks + (st.weeks === 1 ? ' week' : ' weeks') + '</b> with 2 or more workouts. This week: ' + st.thisWeek + ' of 3.</p>' +
      '<p class="hint">Aim for 3 days, with a rest day between. Day D is extra.</p></section>' +
      '<section class="card"><h2>6-week plan</h2><ul class="plan">' + rows + '</ul></section>' +
      '<section class="card"><h2>History</h2>' + (done.length ? done.slice().reverse().slice(0, 30).map((s) =>
        '<button type="button" class="btn wide split" data-act="open" data-id="' + s.id + '"><span>' + esc(HG.planFor(who(), s.day, s.week).name) + '</span><small>' + niceDate(s.date) + '</small></button>').join('') : '<p>No workouts yet. Finished workouts show here.</p>') + '</section>';
  }

  /* ---------- progress ---------- */
  function points(move, metric) {
    return HG.doneSessions(me()).map((s) => {
      const sets = s.entries.filter((e) => e.move === move).flatMap((e) => e.sets.filter((x) => x.done));
      const vals = sets.map((x) => Number(x.v[metric])).filter((n) => Number.isFinite(n));
      if (!vals.length) return null;
      return { date: s.date, y: metric === 'sec' ? vals.reduce((a, b) => a + b, 0) : Math.max(...vals) };
    }).filter(Boolean);
  }
  function metricName(m) { return { level: 'Highest level', added: 'Added weight (lb)', weight: 'Top weight (lb)', reps: 'Best reps in a set', sec: 'Total seconds', count: 'Workouts per week' }[m]; }

  function weekCounts() {
    const out = [];
    const w = HG.weekStart(new Date());
    w.setDate(w.getDate() - 7 * 7);
    for (let i = 0; i < 8; i++) {
      const from = HG.localDate(w);
      w.setDate(w.getDate() + 7);
      const to = HG.localDate(w);
      out.push({ date: from, y: HG.doneSessions(me()).filter((s) => s.date >= from && s.date < to).length });
    }
    return out;
  }

  function chartSvg(pts) {
    const W = 340, H = 200, L = 36, R = 12, T = 12, B = 28;
    const max = Math.max(1, ...pts.map((p) => p.y));
    const top = max <= 4 ? 4 : Math.ceil(max * 1.15 / 4) * 4;
    const x = (i) => pts.length === 1 ? (L + W - R) / 2 : L + 10 + (i * (W - L - R - 10)) / (pts.length - 1);
    const y = (v) => T + (H - T - B) * (1 - v / top);
    const grid = [0, 0.5, 1].map((k) => '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(top * k) + '" y2="' + y(top * k) + '"/><text x="' + (L - 6) + '" y="' + (y(top * k) + 4) + '" text-anchor="end">' + top * k + '</text>').join('');
    const short = (d) => HG.parseDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const ends = pts.length === 1 ? '<text x="' + x(0) + '" y="' + (H - 8) + '" text-anchor="middle">' + short(pts[0].date) + '</text>'
      : '<text x="' + L + '" y="' + (H - 8) + '">' + short(pts[0].date) + '</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">' + short(pts[pts.length - 1].date) + '</text>';
    return '<svg id="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Chart. Press and drag to read values.">' + grid + ends +
      (pts.length > 1 ? '<polyline class="line" points="' + pts.map((p, i) => x(i) + ',' + y(p.y)).join(' ') + '"/>' : '') +
      pts.map((p, i) => '<circle class="pt" data-x="' + x(i) + '" data-y="' + y(p.y) + '" cx="' + x(i) + '" cy="' + y(p.y) + '" r="4"/>').join('') +
      '<line id="cross" class="cross" y1="' + T + '" y2="' + (H - B) + '" x1="0" x2="0" visibility="hidden"/><circle id="hot" class="hot" r="7" visibility="hidden"/></svg>';
  }

  let chartPts = [];
  function progressScreen() {
    const ids = Array.from(new Set(HG.doneSessions(me()).flatMap((s) => s.entries.filter((e) => e.sets.some((x) => x.done)).map((e) => e.move))));
    if (!ids.length) return '<section class="card"><h2>Progress</h2><p>Finish a workout. Your charts start here.</p></section>';
    if (chart.move !== 'count' && !ids.includes(chart.move)) chart.move = ids[0];
    let metrics = chart.move === 'count' ? ['count'] : HG.fields(HG.MOVES[chart.move]);
    if (!metrics.includes(chart.metric)) chart.metric = metrics[0];
    chartPts = chart.move === 'count' ? weekCounts() : points(chart.move, chart.metric);
    const last = chartPts[chartPts.length - 1];
    return '<section class="card"><h2>Progress</h2><label class="lab" for="pick">Show</label><select id="pick">' +
      '<option value="count"' + (chart.move === 'count' ? ' selected' : '') + '>Workouts per week</option>' +
      ids.map((id) => '<option value="' + id + '"' + (id === chart.move ? ' selected' : '') + '>' + esc(HG.MOVES[id].name) + '</option>').join('') + '</select>' +
      (metrics.length > 1 ? '<div class="seg">' + metrics.map((m) => '<button type="button" data-act="metric" data-m="' + m + '" aria-pressed="' + (m === chart.metric) + '">' + FIELD[m] + '</button>').join('') + '</div>' : '') +
      '<h3>' + metricName(chart.metric) + '</h3><p id="readout" class="readout">' + (last ? niceDate(last.date) + ': ' + last.y : 'No numbers yet') + '</p>' +
      (last ? chartSvg(chartPts) : '') + '<p class="hint">Press and drag on the chart to read a value.</p>' +
      '<button type="button" class="btn" data-act="table">' + (chart.table ? 'Hide the numbers' : 'Show the numbers') + '</button>' +
      (chart.table ? '<table><thead><tr><th>' + (chart.move === 'count' ? 'Week of' : 'Date') + '</th><th>' + metricName(chart.metric) + '</th></tr></thead><tbody>' + chartPts.map((p) => '<tr><td>' + niceDate(p.date) + '</td><td>' + p.y + '</td></tr>').join('') + '</tbody></table>' : '') + '</section>';
  }

  function scrub(ev) {
    const svg = $('#chart');
    if (!svg || !chartPts.length) return;
    const box = svg.getBoundingClientRect();
    const px = ((ev.clientX - box.left) / box.width) * 340;
    const dots = $$('.pt', svg);
    let best = 0;
    dots.forEach((d, i) => { if (Math.abs(d.dataset.x - px) < Math.abs(dots[best].dataset.x - px)) best = i; });
    const d = dots[best];
    $('#cross').setAttribute('x1', d.dataset.x); $('#cross').setAttribute('x2', d.dataset.x); $('#cross').setAttribute('visibility', 'visible');
    $('#hot').setAttribute('cx', d.dataset.x); $('#hot').setAttribute('cy', d.dataset.y); $('#hot').setAttribute('visibility', 'visible');
    $('#readout').textContent = niceDate(chartPts[best].date) + ': ' + chartPts[best].y;
  }
  let scrubbing = false;
  document.addEventListener('pointerdown', (ev) => { if (ev.target.closest('#chart')) { scrubbing = true; scrub(ev); } });
  document.addEventListener('pointermove', (ev) => { if (scrubbing) scrub(ev); });
  ['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, () => { scrubbing = false; }));

  /* ---------- more ---------- */
  function levelText() {
    const base = 'The level numbers are on the tower. A higher level is steeper and harder. Moves with the cables use about half the resistance.';
    return base + (data.maxLevel === 8 ? ' On the maker’s 8-level chart, level 1 is about 10% of your body weight and level 8 about 48%.' : ' The maker has a resistance chart for each level count on its site.');
  }
  const ADDED = 'Added weight goes only on the maker’s weight bar or holder (the Summit weight bar is sold separately). Never put loose dumbbells or plates on the board. Load both sides the same and use clips. Count your own weight plus the added weight: check your manual for the weight limit.';

  function moreScreen() {
    return '<section class="card"><h2>Name on this tab</h2><p>Type a name for the “' + (who() === 'him' ? 'Him' : 'Her') + '” tab if you like.</p><input id="name" type="text" maxlength="20" value="' + esc(me().name) + '" placeholder="Name" autocomplete="off"><button type="button" class="btn" data-act="name">Save name</button></section>' +
      '<section class="card" id="backup"><h2>Backup</h2><p><b>Each phone has its own data.</b> Nothing is sent anywhere. A backup holds both tabs from this phone.</p>' +
      '<button type="button" class="btn primary wide" data-act="backup">Save a backup</button>' +
      '<label class="btn wide filebtn">Restore from a backup<input id="restore" type="file" accept=".json,application/json"></label><p id="backup-msg" class="hint" role="status"></p></section>' +
      '<section class="card"><h2>Add to home screen</h2><p>' + INSTALL + '</p></section>' +
      '<section class="card"><h2>Look</h2><div class="seg">' + ['auto', 'light', 'dark'].map((t) => '<button type="button" data-act="theme" data-t="' + t + '" aria-pressed="' + (data.theme === t) + '">' + { auto: 'Phone setting', light: 'Light', dark: 'Dark' }[t] + '</button>').join('') + '</div></section>' +
      '<section class="card"><h2>Total Gym levels and weight</h2><p>' + levelText() + '</p><label class="lab" for="maxlevel">Highest level on your tower</label><select id="maxlevel">' + [6, 7, 8, 9, 10, 11, 12].map((n) => '<option' + (n === data.maxLevel ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><p>' + ADDED + '</p><p>Build up in this order: more reps, then a higher level, then a little added weight.</p><p>Read your Total Gym manual. Lock every pin before you get on. Take off attachments you are not using.</p></section>' +
      '<section class="card"><h2>Safety</h2><p>' + NOTE + '</p><p>Moderate effort. Stop with 2 or 3 reps left. No maximum lifts. Keep breathing. Use the talk test.</p></section>';
  }

  function backupBlob() { return JSON.stringify(Object.assign({ saved: new Date().toISOString() }, data)); }
  async function backup() {
    const name = 'workout-backup-' + HG.localDate(new Date()) + '.json';
    const text = backupBlob();
    const msg = () => $('#backup-msg');
    try {
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
        await navigator.share({ files: [file], title: 'Workout backup' });
        msg().textContent = 'Backup shared ✓'; return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') { msg().textContent = 'Backup not saved. You closed the share sheet.'; return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg().textContent = 'Backup file made: ' + name + '. Look in your downloads or Files app.';
  }
  async function readRestore(file) {
    const msg = $('#backup-msg');
    try {
      if (file.size > 5e6) throw new Error('The file is too big.');
      const raw = JSON.parse(await file.text());
      pendingRestore = HG.validate(raw);
      if (raw.maxLevel === undefined) pendingRestore.maxLevel = data.maxLevel; /* old backups have no setting */
    } catch (e) {
      pendingRestore = null;
      msg.textContent = 'That file was not restored. It is not a good backup from this app. Your data did not change.';
      msg.className = 'err';
      return;
    }
    const n = (w) => pendingRestore.people[w].sessions.length;
    const rows = HG.PEOPLE.map((w) => '<li><span>' + esc(label(w)) + '</span><span>' + data.people[w].sessions.length + ' now → ' + n(w) + ' after</span></li>').join('');
    const open = HG.PEOPLE.some((w) => data.people[w].active) ? '<p><b>The workout that is open now will be lost.</b></p>' : '';
    openSheet('Restore this backup?', '<p>The backup has ' + (n('him') + n('her')) + ' finished workout' + (n('him') + n('her') === 1 ? '' : 's') + '. It will replace what is on this phone, for both tabs.</p><ul class="list">' + rows + '</ul>' + open + '<button type="button" class="btn primary wide" data-act="restore-yes">Restore it</button><button type="button" class="btn wide" data-act="close">Cancel</button>');
  }

  const NOTE = 'Ask your doctor before you start. Stop and get emergency help for chest pain, faintness or unusual shortness of breath. Do not train after drinking or when you feel unwell. Drink water.';

  /* ---------- render ---------- */
  function render() {
    shownDate = HG.localDate(new Date());
    document.documentElement.dataset.theme = data.theme;
    document.documentElement.dataset.person = who();
    $('meta[name="theme-color"]').content = who() === 'her' ? '#b0265f' : '#1d5fbf';
    $$('#people button').forEach((b) => { b.textContent = label(b.dataset.who); b.setAttribute('aria-selected', String(b.dataset.who === who())); });
    $$('#nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.view === view ? 'page' : 'false'));
    const y = window.scrollY;
    $('#main').innerHTML = view === 'today' ? todayScreen() : view === 'week' ? weekScreen() : view === 'progress' ? progressScreen() : moreScreen();
    window.scrollTo(0, y);
    $('#note').hidden = data.seenNote;
  }
  function go(v) { view = v; viewSession = null; render(); window.scrollTo(0, 0); }

  function finishSet(ei, si) {
    const s = session();
    const e = s && s.entries[ei];
    const set = e && e.sets[si];
    if (!set || set.done) return;
    const move = HG.MOVES[e.move];
    const count = move.unit === 'sec' ? 'sec' : 'reps';
    let problem = '';
    if (!(Number(set.v[count]) > 0)) problem = 'Type the ' + (count === 'sec' ? 'seconds' : 'reps') + ' first.';
    else if (move.kind === 'db' && set.v.weight === '') problem = 'Type the weight first. Type 0 for no weight.';
    else if (move.kind === 'tg' && set.v.level === '') problem = 'Type the level first (1 to 12).';
    if (problem) {
      const btn = $('[data-act="done"][data-e="' + ei + '"][data-s="' + si + '"]');
      if (btn) { const p = $('.err', btn.parentNode); p.textContent = problem; p.hidden = false; }
      return;
    }
    if (move.kind === 'tg' && set.v.added === '') set.v.added = 0;
    remember();
    if (s === me().active && !s.entries.some((x) => x.sets.some((y) => y.done))) s.date = HG.localDate(new Date()); /* started one day, trained another */
    set.done = true;
    if (running && running.e === ei && running.s === si) running = null;
    doneAt = Date.now();
    save(); render();
    if (!viewSession && e.role !== 'cardio') startRest(HG.PLAN[who()].rest);
    toast('Set ' + (si + 1) + ' done ✓ ' + setText(move, set.v), true);
  }

  function howSheet(ei) {
    const m = HG.MOVES[session().entries[ei].move];
    openSheet(m.name, '<div class="big">' + HG.picture(m.id, m.name, true) + '</div>' + videoLink(m) + (m.video ? '<p class="hint">Total Gym video. Needs internet. It may show a different model.</p>' : '') + '<p>' + esc(m.how) + '</p>' + (m.kind === 'tg' ? '<p class="hint">' + esc(ADDED) + '</p>' : '') + (m.need ? '<p class="hint">Uses the ' + esc(m.need) + '. No ' + esc(m.need) + '? Tap Swap.</p>' : '') + '<p class="hint">Stop if it hurts.</p>');
  }
  function swapSheet(ei) {
    const e = session().entries[ei];
    const m = HG.MOVES[e.move];
    const s = session();
    /* a planned move that was swapped out for this one is always offered again */
    const back = HG.PLAN[who()].days.find((d) => d.id === s.day).moves.map((x) => x[0])
      .filter((id) => !m.swap.includes(id) && HG.MOVES[id].swap.includes(e.move) && !s.entries.some((x) => x.move === id));
    openSheet('Swap ' + m.name, back.concat(m.swap).map((id) => { const x = HG.MOVES[id]; return '<button type="button" class="btn wide split" data-act="swap-to" data-e="' + ei + '" data-id="' + id + '"><span>' + esc(x.name) + '</span><small>' + (back.includes(id) ? 'your plan · ' : '') + (x.need ? 'uses ' + esc(x.need) : 'no attachment') + '</small></button>'; }).join(''));
  }
  function swapTo(ei, id) {
    const s = session();
    const e = s.entries[ei];
    const m = HG.MOVES[id];
    if (s.entries.length >= 40 && e.sets.some((x) => x.done)) return toast('Too many swaps in one workout. Finish this one first.'); /* 40 is the most a saved workout holds */
    remember();
    const open = e.sets.filter((x) => !x.done).length;
    const done = e.sets.filter((x) => x.done);
    const sameUnit = m.unit === HG.MOVES[e.move].unit;
    const lo = sameUnit ? e.lo : (m.unit === 'sec' ? 60 : 10);
    const hi = sameUnit ? e.hi : (m.unit === 'sec' ? 60 : 12);
    const next = HG.newEntry(me(), id, Math.max(1, open), lo, hi, e.role);
    if (done.length) { e.sets = done; s.entries.splice(ei + 1, 0, next); }
    else s.entries[ei] = next;
    running = null; save(); closeSheet(); render(); toast('Swapped to ' + m.name + '.', true);
  }
  function editSheet(ei, si) {
    const e = session().entries[ei];
    const m = HG.MOVES[e.move];
    const v = e.sets[si].v;
    openSheet(m.name + ' · set ' + (si + 1), HG.fields(m).map((f) => '<label class="lab">' + FIELD[f] + '<input type="text" inputmode="decimal" class="edit" data-f="' + f + '" value="' + esc(v[f]) + '"></label>').join('') +
      '<button type="button" class="btn primary wide" data-act="edit-save" data-e="' + ei + '" data-s="' + si + '">Save</button><p class="err" role="alert" hidden></p>' +
      '<button type="button" class="btn wide" data-act="edit-undone" data-e="' + ei + '" data-s="' + si + '">Mark as not done</button>' +
      '<button type="button" class="btn danger wide" data-act="edit-remove" data-e="' + ei + '" data-s="' + si + '">Remove set</button>');
  }

  const actions = {
    start(b) { remember(); HG.startSession(who(), me(), b.dataset.day, new Date()); save(); view = 'today'; render(); window.scrollTo(0, 0); toast('Workout started. Warm up first.'); },
    done(b) { finishSet(+b.dataset.e, +b.dataset.s); },
    step(b) {
      const e = session().entries[+b.dataset.e];
      const f = b.dataset.f, si = +b.dataset.s;
      const cur = Number(e.sets[si].v[f]) || 0;
      const v = HG.carry(e, si, f, cur + Number(b.dataset.d) * STEP[f]);
      showCarried(+b.dataset.e, si, f, v, true); save();
    },
    edit(b) { if (Date.now() - doneAt < 800) return; editSheet(+b.dataset.e, +b.dataset.s); },
    'edit-save'(b) {
      const e = session().entries[+b.dataset.e];
      const set = e.sets[+b.dataset.s];
      const counted = (f) => f === 'reps' || f === 'sec';
      const bad = $$('#sheet .edit').find((i) => {
        const v = HG.clean(i.dataset.f, i.value);
        return i.value.trim() !== '' && (v === '' || (counted(i.dataset.f) && set.done && !(v > 0)));
      });
      if (bad) {
        const p = $('#sheet .err');
        p.textContent = FIELD[bad.dataset.f] + (counted(bad.dataset.f) ? ': type a number above 0. To drop the set, tap Remove set.' : ': type a number.');
        p.hidden = false;
        return;
      }
      remember();
      $$('#sheet .edit').forEach((i) => {
        const f = i.dataset.f, v = HG.clean(f, i.value);
        if (v === '' || v === set.v[f]) return;
        set.v[f] = v;
        e.sets.forEach((x, j) => { if (j > +b.dataset.s && !x.done) x.v[f] = v; });
      });
      save(); closeSheet(); render(); toast('Set changed ✓', true);
    },
    'edit-undone'(b) { remember(); session().entries[+b.dataset.e].sets[+b.dataset.s].done = false; save(); closeSheet(); stopRest(); render(); toast('Set marked not done.', true); },
    'edit-remove'(b) { remember(); session().entries[+b.dataset.e].sets.splice(+b.dataset.s, 1); running = null; save(); closeSheet(); render(); toast('Set removed.', true); },
    add(b) {
      const e = session().entries[+b.dataset.e];
      if (e.sets.length >= HG.MAX_SETS) return toast(HG.MAX_SETS + ' sets is the limit.');
      remember();
      const prev = e.sets[e.sets.length - 1];
      e.sets.push(prev ? { v: HG.clone(prev.v), done: false } : HG.newSets(me(), e.move, 1, e.lo)[0]);
      save(); render(); toast('Set added.', true);
    },
    remove(b) {
      const e = session().entries[+b.dataset.e];
      let i = e.sets.length - 1;
      while (i >= 0 && e.sets[i].done) i--;
      if (i < 0) return toast(e.sets.length ? 'All sets are done. Tap a done set to remove it.' : 'No sets to remove.');
      remember(); e.sets.splice(i, 1); running = null; save(); render(); toast('Set removed.', true);
    },
    how(b) { howSheet(+b.dataset.e); },
    swap(b) { swapSheet(+b.dataset.e); },
    'swap-to'(b) { swapTo(+b.dataset.e, b.dataset.id); },
    tick(b) {
      const list = session()[b.dataset.k], i = +b.dataset.i;
      const at = list.indexOf(i);
      if (at >= 0) list.splice(at, 1); else list.push(i);
      save(); render();
    },
    run(b) { const e = session().entries[+b.dataset.e]; const goal = Number(e.sets[+b.dataset.s].v.sec); if (!(goal > 0)) return toast('Type the seconds first.'); stopRest(); running = { sid: session().id, e: +b.dataset.e, s: +b.dataset.s, start: Date.now(), goal }; render(); tick(); toast('Timer started.'); },
    'stop-run'() {
      const r = running; if (!r) return;
      running = null;
      session().entries[r.e].sets[r.s].v.sec = Math.max(1, Math.floor((Date.now() - r.start) / 1000));
      save(); render(); toast('Timer stopped. Tap ✓ to log it.');
    },
    finish() {
      const s = me().active;
      const done = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
      if (!done) return toast('No sets are done yet. Tap ✓ on a set first.');
      const left = s.entries.reduce((n, e) => n + e.sets.filter((x) => !x.done).length, 0);
      openSheet('Finish workout?', '<p>' + done + (done === 1 ? ' set done' : ' sets done') +(left ? ', ' + left + ' not done' : '') + '.</p><button type="button" class="btn primary wide" data-act="finish-yes">Yes, finish</button><button type="button" class="btn wide" data-act="close">Keep going</button>');
    },
    'finish-yes'() {
      remember();
      const s = me().active; s.finished = true;
      me().sessions.push(s); me().active = null;
      running = null; stopRest(); save(); closeSheet(); go('today'); toast('Workout saved ✓ Drink some water.', true);
    },
    discard() { openSheet('Throw away this workout?', '<p>The sets in this workout will not be saved.</p><button type="button" class="btn danger wide" data-act="discard-yes">Throw it away</button><button type="button" class="btn wide" data-act="close">Keep it</button>'); },
    'discard-yes'() { remember(); me().active = null; running = null; stopRest(); save(); closeSheet(); go('today'); toast('Workout thrown away.', true); },
    delete() { openSheet('Delete this workout?', '<p>It leaves your history and charts.</p><button type="button" class="btn danger wide" data-act="delete-yes">Delete</button><button type="button" class="btn wide" data-act="close">Keep it</button>'); },
    'delete-yes'() { remember(); const at = HG.doneSessions(me()).filter((s) => s.day !== 'D').findIndex((s) => s.id === viewSession); if (at >= 0 && at < (me().base || 0)) me().base--; /* it was before "start again" */ me().sessions = me().sessions.filter((s) => s.id !== viewSession); save(); closeSheet(); go('week'); toast('Workout deleted.', true); },
    open(b) { viewSession = b.dataset.id; view = 'week'; stopRest(); render(); window.scrollTo(0, 0); },
    back() { go('week'); },
    restart() { remember(); me().base = HG.progWeek(me()).all; save(); render(); toast('Back to week 1.', true); },
    undo() { undo(); },
    close() { closeSheet(); },
    metric(b) { chart.metric = b.dataset.m; render(); },
    table() { chart.table = !chart.table; render(); },
    theme(b) { data.theme = b.dataset.t; save(); render(); },
    name() { me().name = $('#name').value.trim().slice(0, 20); save(); render(); toast('Name saved ✓'); },
    backup() { backup(); },
    'restore-yes'() {
      if (!pendingRestore) return closeSheet();
      try { localStorage.setItem(HG.KEY + '-before-restore', JSON.stringify(data)); } catch (e) { /* no space: restore still works */ }
      data = pendingRestore; pendingRestore = null; data.seenNote = true;
      undoStack.him = []; undoStack.her = []; running = null; stopRest();
      save(); closeSheet(); render(); toast('Backup restored ✓');
    },
    'install-ok'() { data.seenInstall = true; save(); render(); },
    'note-ok'() { data.seenNote = true; save(); render(); },
    'rest-more'() { if (rest) { rest.end = Math.max(rest.end, Date.now()) + 30000; rest.rang = false; tick(); } },
    'rest-skip'() { stopRest(); },
  };

  /* Show a carried value in the boxes without a redraw, so the keyboard stays open. */
  function showCarried(ei, si, f, v, alsoSource) {
    session().entries[ei].sets.forEach((s, j) => {
      if (j < si || (j > si && s.done) || (j === si && !alsoSource)) return;
      const box = $('input[data-f="' + f + '"][data-e="' + ei + '"][data-s="' + j + '"]');
      if (box) box.value = v;
    });
  }

  /* These redraw the screen, so the second tap of a double tap would hit a different button. */
  const MOVES_SCREEN = ['done', 'start', 'finish-yes', 'discard-yes', 'delete-yes', 'swap-to', 'edit-save', 'edit-undone', 'edit-remove'];
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act], [data-view], [data-who]');
    if (!b) return;
    const last = lastRedraw;
    if (last && Date.now() - last.t < 400 && Math.abs(window.scrollY - last.sy) < 5 && Math.hypot(ev.clientX - last.x, ev.clientY - last.y) < 30) return;
    lastRedraw = null; /* only the very next tap can be the second half of a double tap */
    if (b.dataset.act) {
      const before = $('#main').firstElementChild;
      if (actions[b.dataset.act]) actions[b.dataset.act](b);
      if (MOVES_SCREEN.includes(b.dataset.act) && $('#main').firstElementChild !== before && (ev.clientX || ev.clientY)) lastRedraw = { t: Date.now(), x: ev.clientX, y: ev.clientY, sy: window.scrollY };
      return;
    }
    if (b.dataset.view) return go(b.dataset.view);
    if (b.dataset.who && b.dataset.who !== data.tab) {
      data.tab = b.dataset.who; running = null; $('#toast').hidden = true; stopRest(); closeSheet(); viewSession = null; chart = { move: '', metric: '', table: false }; save(); render(); window.scrollTo(0, 0);
    }
  });
  document.addEventListener('input', (ev) => {
    const i = ev.target.closest('input[data-f][data-e]');
    if (!i) return;
    const ei = +i.dataset.e, si = +i.dataset.s, f = i.dataset.f;
    const e = session().entries[ei];
    const v = HG.carry(e, si, f, i.value);
    showCarried(ei, si, f, v, false); save();
  });
  /* When the box loses focus, show the value as it was kept (limits applied). */
  document.addEventListener('focusout', (ev) => {
    const i = ev.target.closest && ev.target.closest('input[data-f][data-e]');
    const s = i && session();
    const set = s && s.entries[+i.dataset.e] && s.entries[+i.dataset.e].sets[+i.dataset.s];
    if (set) i.value = set.v[i.dataset.f];
  });
  document.addEventListener('focusin', (ev) => { if (ev.target.matches('input[inputmode]')) setTimeout(() => ev.target.select && ev.target.select(), 0); });
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'maxlevel') { data.maxLevel = +ev.target.value; save(); render(); toast('Highest level: ' + data.maxLevel + ' ✓'); }
    if (ev.target.id === 'pick') { chart.move = ev.target.value; chart.metric = ''; render(); }
    if (ev.target.id === 'restore' && ev.target.files[0]) { readRestore(ev.target.files[0]); ev.target.value = ''; }
  });

  /* Another tab or window saved. Take its data, so this one does not write over it. */
  window.addEventListener('storage', (ev) => {
    if (ev.key !== HG.KEY && ev.key !== null) return;
    const tab = data.tab, before = JSON.stringify(data.people);
    data = load(); data.tab = tab;
    if (JSON.stringify(data.people) === before) return;
    undoStack.him = []; undoStack.her = []; running = null; closeSheet();
    if (viewSession && !me().sessions.some((s) => s.id === viewSession)) viewSession = null;
    render();
  });
  /* The app can stay open for days: "today" must follow the clock. */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && shownDate !== HG.localDate(new Date())) render(); });

  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
