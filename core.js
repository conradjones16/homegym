/* Data rules: storage, plan, carry-down, progress, backup check. No screen code here. */
'use strict';
(function (root) {
  const HG = root.HG;
  const KEY = 'hg-data-v1';
  const PEOPLE = ['him', 'her'];
  const WEEKS = 6;
  const MAX_SETS = 10;
  const LIMITS = { level: [1, 12], added: [0, 200], weight: [0, 35], reps: [0, 200], sec: [0, 3600] };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const blankPerson = () => ({ name: '', base: 0, sessions: [], active: null });
  const blank = () => ({ app: 'home-workout', version: 1, seenNote: false, seenInstall: false, theme: 'auto', tab: 'him', maxLevel: 8, people: { him: blankPerson(), her: blankPerson() } });

  function fields(move) {
    const count = move.unit === 'sec' ? 'sec' : 'reps';
    if (move.kind === 'tg') return ['level', 'added', count];
    if (move.kind === 'db') return ['weight', count];
    return [count];
  }

  /* Keep a typed value inside its limits. Returns '' for an empty or unreadable value. */
  function clean(field, value) {
    if (value === '' || value === null || value === undefined) return '';
    const n = Number(String(value).replace(',', '.'));
    if (!Number.isFinite(n)) return '';
    const [lo, hi] = LIMITS[field];
    const c = Math.min(hi, Math.max(lo, n));
    return field === 'weight' || field === 'added' ? Math.round(c * 2) / 2 : Math.round(c);
  }

  /* A typed value goes to set i and to every later set that is not done. Only that field moves. */
  function carry(entry, i, field, value) {
    const v = clean(field, value);
    entry.sets.forEach((s, j) => {
      if (j === i || (j > i && !s.done)) s.v[field] = v;
    });
    return v;
  }

  function doneSessions(person) {
    return person.sessions.filter((s) => s.finished);
  }

  /* The program week follows finished core workouts: 3 core workouts make one week. */
  function progWeek(person) {
    const all = doneSessions(person).filter((s) => s.day !== 'D').length;
    const core = Math.max(0, all - (person.base || 0)); /* base: workouts before "start again" */
    return { week: Math.min(WEEKS, Math.floor(core / 3) + 1), core, all, complete: core >= WEEKS * 3 };
  }

  /* The core days not yet done in this program week, in order. The first one is next. */
  function daysLeft(person) {
    const n = progWeek(person).core % 3;
    const did = n ? doneSessions(person).filter((s) => s.day !== 'D').slice(-n).map((s) => s.day) : [];
    return ['A', 'B', 'C'].filter((d) => !did.includes(d));
  }

  function nextDay(person) { return daysLeft(person)[0]; }

  function cardioScale(week) { return week === 1 ? 0.65 : week === 2 ? 0.75 : week === 3 ? 0.9 : 1; }

  function planFor(who, dayId, week) {
    const day = HG.PLAN[who].days.find((d) => d.id === dayId);
    const moves = day.moves.map(([id, role, sets, lo, hi]) => {
      if (role === 'cardio') {
        const sec = Math.max(30, Math.round((lo * cardioScale(week)) / 15) * 15);
        return { id, role, sets, lo: sec, hi: sec };
      }
      return { id, role, sets: week === 1 ? Math.min(2, sets) : sets, lo, hi };
    });
    return { id: day.id, name: day.name, optional: !!day.optional, moves };
  }

  /* About how long the session takes, in minutes: warm-up 5, cool-down 4, work, rest. */
  function minutes(who, dayId, week) {
    const rest = HG.PLAN[who].rest;
    let sec = 9 * 60;
    for (const m of planFor(who, dayId, week).moves) {
      if (m.role === 'cardio') sec += m.sets * m.lo + (m.sets - 1) * 15 + 30;
      else sec += m.sets * (35 + rest) + 30;
    }
    return Math.round(sec / 60);
  }

  /* Last finished entry of this move for this person. */
  function lastEntry(person, moveId) {
    for (let k = person.sessions.length - 1; k >= 0; k--) {
      const s = person.sessions[k];
      if (!s.finished) continue;
      const sets = s.entries.filter((e) => e.move === moveId).flatMap((e) => e.sets.filter((x) => x.done));
      if (sets.length) return { date: s.date, sets: sets.map((x) => x.v), lo: s.entries.find((e) => e.move === moveId).lo };
    }
    return null;
  }

  function newSets(person, moveId, count, lo) {
    const move = HG.MOVES[moveId];
    const last = lastEntry(person, moveId);
    const out = [];
    for (let i = 0; i < count; i++) {
      const prev = last ? last.sets[Math.min(i, last.sets.length - 1)] : null;
      const v = {};
      for (const f of fields(move)) {
        if (f === 'sec') v[f] = lo; /* cardio time follows the plan week */
        else if (prev && prev[f] !== undefined && prev[f] !== '') v[f] = prev[f];
        else if (f === 'level') v[f] = move.level || 2;
        else if (f === 'added') v[f] = 0;
        else if (f === 'weight') v[f] = '';
        else v[f] = lo;
      }
      out.push({ v, done: false });
    }
    return out;
  }

  function newEntry(person, moveId, sets, lo, hi, role) {
    return { move: moveId, lo, hi, role, sets: newSets(person, moveId, sets, lo) };
  }

  function startSession(who, person, dayId, now) {
    const week = progWeek(person).week;
    const plan = planFor(who, dayId, week);
    person.active = {
      id: 's' + now.getTime().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      day: dayId, week, date: localDate(now), finished: false, warm: [], cool: [],
      entries: plan.moves.map((m) => newEntry(person, m.id, m.sets, m.lo, m.hi, m.role)),
    };
    return person.active;
  }

  /* Next step: more reps, then a higher level, then a little added weight. */
  function suggestion(person, moveId, hi, maxLevel) {
    const top = maxLevel || 8;
    const move = HG.MOVES[moveId];
    const last = lastEntry(person, moveId);
    if (!last || move.nosuggest || move.unit === 'sec' || move.kind === 'cardio') return '';
    const reps = Math.min(...last.sets.map((v) => Number(v.reps) || 0));
    if (reps < hi) return 'Next step: add 1 or 2 reps (up to ' + hi + ').';
    if (move.kind === 'tg') {
      const level = Math.max(...last.sets.map((v) => Number(v.level) || 1));
      if (level < top) return 'All reps done. If it felt easy, try level ' + (level + 1) + ' with fewer reps.';
      return 'All reps at level ' + level + '. If easy, add a small weight (about 5 lb).';
    }
    if (move.kind === 'db') {
      const w = Math.max(...last.sets.map((v) => Number(v.weight) || 0));
      if (w < 35) return 'All reps done. If it felt easy, try ' + Math.min(35, w + (w < 15 ? 2.5 : 5)) + ' lb with fewer reps.';
      return 'All reps at 35 lb. Lower more slowly.';
    }
    return 'All reps done. Move more slowly, or swap to a harder move.';
  }

  function localDate(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
  function weekStart(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  /* Weeks in a row (Monday to Sunday) with 2 or more workouts. The current week does not break it. */
  function streak(person, now) {
    const count = {};
    for (const s of doneSessions(person)) {
      const k = localDate(weekStart(parseDate(s.date)));
      count[k] = (count[k] || 0) + 1;
    }
    const w = weekStart(now);
    const thisWeek = count[localDate(w)] || 0;
    let n = thisWeek >= 2 ? 1 : 0;
    for (;;) {
      w.setDate(w.getDate() - 7);
      if ((count[localDate(w)] || 0) >= 2) n++; else break;
    }
    return { weeks: n, thisWeek };
  }

  /* ---------- backup check: build a clean copy, or throw. Nothing unknown passes. ---------- */
  function fail(why) { throw new Error(why); }
  const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  function str(v, max, what) { if (typeof v !== 'string' || v.length > max) fail('Bad ' + what); return v; }
  function num(v, lo, hi, what) { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) fail('Bad ' + what); return v; }
  function arr(v, max, what) { if (!Array.isArray(v) || v.length > max) fail('Bad ' + what); return v; }

  function checkSession(s, finished) {
    if (!isObj(s)) fail('Bad workout');
    const day = str(s.day, 1, 'day');
    if (!'ABCD'.includes(day) || !day) fail('Bad day');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str(s.date, 10, 'date'))) fail('Bad date');
    const id = str(s.id, 40, 'id');
    if (!/^[a-z0-9]+$/i.test(id)) fail('Bad id');
    return {
      id, day, week: num(s.week, 1, WEEKS, 'week'), date: s.date, finished,
      warm: arr(s.warm || [], 20, 'warm-up').map((n) => num(n, 0, 20, 'warm-up')),
      cool: arr(s.cool || [], 20, 'cool-down').map((n) => num(n, 0, 20, 'cool-down')),
      entries: arr(s.entries, 40, 'moves').map((e) => {
        if (!isObj(e) || typeof e.move !== 'string' || !Object.prototype.hasOwnProperty.call(HG.MOVES, e.move)) fail('Unknown move');
        const fs = fields(HG.MOVES[e.move]);
        return {
          move: e.move, lo: num(e.lo, 0, 3600, 'target'), hi: num(e.hi, 0, 3600, 'target'),
          role: ['main', 'acc', 'cardio'].includes(e.role) ? e.role : 'acc',
          sets: arr(e.sets, MAX_SETS, 'sets').map((x) => {
            if (!isObj(x) || !isObj(x.v) || typeof x.done !== 'boolean') fail('Bad set');
            const v = {};
            for (const f of fs) v[f] = x.v[f] === '' || x.v[f] === undefined ? '' : num(x.v[f], LIMITS[f][0], LIMITS[f][1], f);
            return { v, done: x.done };
          }),
        };
      }),
    };
  }

  function validate(data) {
    if (!isObj(data) || data.app !== 'home-workout' || data.version !== 1 || !isObj(data.people)) fail('This is not a backup from this app.');
    const out = blank();
    out.seenNote = data.seenNote === true;
    out.seenInstall = data.seenInstall === true;
    out.theme = ['auto', 'light', 'dark'].includes(data.theme) ? data.theme : 'auto';
    out.tab = data.tab === 'her' ? 'her' : 'him';
    out.maxLevel = data.maxLevel === undefined ? 8 : num(data.maxLevel, 6, 12, 'top level'); /* older data has no setting */
    for (const who of PEOPLE) {
      const p = data.people[who];
      if (!isObj(p)) fail('A person is missing.');
      out.people[who] = {
        name: str(p.name, 20, 'name'),
        base: num(p.base || 0, 0, 5000, 'plan start'),
        sessions: arr(p.sessions, 5000, 'history').map((s) => checkSession(s, true)),
        active: p.active ? checkSession(p.active, false) : null,
      };
    }
    return out;
  }

  Object.assign(HG, {
    KEY, PEOPLE, WEEKS, MAX_SETS, LIMITS, clone, blank, fields, clean, carry, progWeek, daysLeft, nextDay, planFor, minutes,
    lastEntry, newSets, newEntry, startSession, suggestion, localDate, parseDate, weekStart, streak, doneSessions, validate,
  });
})(typeof window !== 'undefined' ? window : globalThis);
