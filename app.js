'use strict';
/* My Gym Journal — everything runs on this device. Data lives in IndexedDB. */

/* ===================== helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fmtShort = s => { const d = parseYmd(s); return `${pad(d.getDate())} ${MON[d.getMonth()]}`; };
const fmtLong = s => { const d = parseYmd(s); return `${DAYL[d.getDay()]} ${d.getDate()} ${MONL[d.getMonth()]}`; };
const norm = s => String(s || '').trim().toLowerCase();
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const int = v => { const n = parseInt(String(v ?? ''), 10); return Number.isFinite(n) ? n : null; };

const TYPES = {
  strength: { label: 'Strength Training', short: 'Strength' },
  cardio: { label: 'Cardio', short: 'Cardio' },
  rest: { label: 'Rest Day', short: 'Rest' },
  other: { label: 'Other', short: 'Other' }
};
const STARTER_EXERCISES = ['Machine Chest Press', 'Lat Pull Down Machine', 'Dumbbell Bicep Curls', 'Dumbbell Shoulder Press',
  'Cable Extensions', 'Body Weight Box Squats', 'Leg Extension', 'Glute Bridge', 'Standing Calf Raises', 'Leg Raises', 'Half Crunches'];

const ICON = {
  home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7.5L21 11"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/></svg>',
  history: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  settings: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  share: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12v7.5h14V12"/></svg>',
  restore: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5V15M7.5 11L12 15.5 16.5 11"/><path d="M5 12v7.5h14V12"/></svg>',
  copy: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0013 3.5H6A2.5 2.5 0 003.5 6v7A2.5 2.5 0 006 15.5h2.5"/></svg>'
};

/* ===================== storage (IndexedDB) ===================== */
let db = null;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('my-gym-journal', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('workouts')) d.createObjectStore('workouts', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}
function run(store, mode, fn) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    let out;
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
    const s = Array.isArray(store) ? store.map(n => t.objectStore(n)) : t.objectStore(store);
    const r = fn(s);
    if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
  });
}
/* Fallback: if Safari refuses IndexedDB, keep the journal in localStorage instead. */
let useLS = false;
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
const lsKey = store => (store === 'workouts' ? 'gj-workouts' : 'gj-meta');
const lsId = store => (store === 'workouts' ? 'id' : 'key');
const dbAll = store => (useLS ? Promise.resolve(LS.get(lsKey(store))) : run(store, 'readonly', s => s.getAll()));
const dbPut = (store, v) => {
  if (!useLS) return run(store, 'readwrite', s => s.put(v));
  try { const k = lsId(store), list = LS.get(lsKey(store)).filter(x => x[k] !== v[k]); list.push(v); LS.set(lsKey(store), list); return Promise.resolve(); }
  catch (e) { return Promise.reject(e); }
};
const dbDel = (store, key) => {
  if (!useLS) return run(store, 'readwrite', s => s.delete(key));
  try { LS.set(lsKey(store), LS.get(lsKey(store)).filter(x => x[lsId(store)] !== key)); return Promise.resolve(); } catch (e) { return Promise.reject(e); }
};
const dbReplaceAll = list => {
  if (!useLS) return run('workouts', 'readwrite', s => { s.clear(); list.forEach(w => s.put(w)); });
  try { LS.set('gj-workouts', list); return Promise.resolve(); } catch (e) { return Promise.reject(e); }
};
const dbAddMany = list => {
  if (!useLS) return run('workouts', 'readwrite', s => { list.forEach(w => s.put(w)); });
  try { const ids = new Set(list.map(w => w.id)); LS.set('gj-workouts', LS.get('gj-workouts').filter(w => !ids.has(w.id)).concat(list)); return Promise.resolve(); }
  catch (e) { return Promise.reject(e); }
};

/* ===================== state ===================== */
const S = {
  workouts: [],
  settings: { theme: 'dark', unit: 'kg', lastBackup: null },
  tab: 'home'
};
const F = { q: '', type: 'all', from: '', to: '', dates: false };
let E = null; // editor state

const sortWorkouts = () => S.workouts.sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
const byId = id => S.workouts.find(w => w.id === id);
const saveSettings = () => dbPut('meta', { key: 'settings', value: S.settings }).catch(() => {});

/* ===================== units & formatting ===================== */
const KG_LB = 2.20462;
const unit = () => S.settings.unit;
const toDisp = kg => (unit() === 'lb' ? Math.round(kg * KG_LB * 10) / 10 : Math.round(kg * 100) / 100);
const fromDisp = v => { const n = num(v); if (n === null) return null; return Math.round((unit() === 'lb' ? n / KG_LB : n) * 1000) / 1000; };
const fmtW = kg => `${toDisp(kg)} ${unit()}`;

function repsText(ex) {
  if (Array.isArray(ex.individualSetReps) && ex.individualSetReps.length) {
    const r = ex.individualSetReps.filter(n => n !== null && n !== undefined);
    if (r.length) return r.join(', ');
  }
  if (ex.defaultReps != null && ex.sets != null) return `${ex.defaultReps} × ${ex.sets}`;
  if (ex.defaultReps != null) return `${ex.defaultReps} reps`;
  if (ex.sets != null) return `${ex.sets} sets`;
  return '';
}
function exLine(ex) {
  const w = ex.weightKg != null ? fmtW(ex.weightKg) : '';
  const r = repsText(ex);
  return [w, r ? `(${r})` : ''].filter(Boolean).join(' ');
}
const typeOf = w => TYPES[w.workoutType] ? w.workoutType : 'other';
const titleOf = w => [w.dayNumber != null ? `Day ${w.dayNumber}` : null, TYPES[typeOf(w)].label].filter(Boolean).join(' · ');

/* ===================== progress helpers ===================== */
function exerciseHistory(name, excludeId) {
  const key = norm(name), out = [];
  if (!key) return out;
  for (const w of S.workouts) {
    if (w.id === excludeId) continue;
    for (const ex of w.exercises) if (norm(ex.name) === key) out.push({ date: w.date, wid: w.id, ex });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
function prevWeight(name, beforeDate, excludeId) {
  return exerciseHistory(name, excludeId).find(h => h.date < beforeDate && h.ex.weightKg != null) || null;
}
function diffInfo(curKg, prevKg) {
  const d = Math.round((toDisp(curKg) - toDisp(prevKg)) * 100) / 100;
  if (d > 0) return { cls: 'up', text: `▲ +${d} ${unit()}` };
  if (d < 0) return { cls: 'down', text: `▼ −${Math.abs(d)} ${unit()}` };
  return { cls: 'same', text: 'Same weight' };
}
function knownExerciseNames() {
  const seen = new Map();
  for (const w of S.workouts) for (const ex of w.exercises) { const k = norm(ex.name); if (k && !seen.has(k)) seen.set(k, ex.name.trim()); }
  for (const n of STARTER_EXERCISES) if (!seen.has(norm(n))) seen.set(norm(n), n);
  return [...seen.values()];
}

/* ===================== UI plumbing ===================== */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function applyTheme() {
  document.documentElement.dataset.theme = S.settings.theme;
  const m = $('meta[name="theme-color"]'); if (m) m.content = S.settings.theme === 'light' ? '#F5F3EE' : '#100F1A';
  try { localStorage.setItem('gj-theme', S.settings.theme); } catch (e) {}
}
function dialog({ title, text, actions, requireWord }) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'dlg-back';
    el.innerHTML = `<div class="dlg" role="alertdialog" aria-modal="true" aria-label="${esc(title)}">
      <h3>${esc(title)}</h3><p>${esc(text)}</p>
      ${requireWord ? `<input class="in" autocomplete="off" autocapitalize="characters" placeholder="Type ${esc(requireWord)}" aria-label="Type ${esc(requireWord)} to confirm">` : ''}
      <div class="dlg-actions">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-i="${i}" ${a.needsWord ? 'disabled' : ''}>${esc(a.label)}</button>`).join('')}</div></div>`;
    document.body.appendChild(el);
    const done = v => { el.remove(); resolve(v); };
    const input = $('input', el);
    if (input) input.addEventListener('input', () => {
      $$('button[data-i]', el).forEach(b => { if (actions[b.dataset.i].needsWord) b.disabled = input.value.trim().toUpperCase() !== requireWord; });
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-i]');
      if (b) done(actions[b.dataset.i].value);
      else if (e.target === el) done(null);
    });
  });
}
const confirmBox = (title, text, label, danger = true) =>
  dialog({ title, text, actions: [{ label, value: true, cls: danger ? 'danger' : 'primary' }, { label: 'Cancel', value: false }] });

function showSheet(title, bodyHTML) {
  closeSheet();
  const el = document.createElement('div');
  el.className = 'sheet-back'; el.id = 'sheet';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sh-head"><h2>${esc(title)}</h2><button class="icon-btn" data-act="sheet-close" aria-label="Close">${ICON.x}</button></div>
    <div class="sh-body">${bodyHTML}</div></div>`;
  document.body.appendChild(el);
}
const closeSheet = () => { const s = $('#sheet'); if (s) s.remove(); };
function showScreen(html, id) {
  closeScreen(id);
  const el = document.createElement('section');
  el.className = 'screen'; el.id = id; el.innerHTML = html;
  $('#overlay').appendChild(el);
  return el;
}
const closeScreen = id => { const s = document.getElementById(id); if (s) s.remove(); };

/* ===================== Home ===================== */
function arc(cx, cy, r, a0, a1) {
  const p = a => { const t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function weekDays() {
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset + i); return { date: ymd(d), idx: i }; });
}
function ringSVG() {
  const days = weekDays(), t = today(), span = 360 / 7, gap = 10, R = 108, cx = 150, cy = 150;
  const initials = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const prio = { strength: 0, cardio: 1, other: 2, rest: 3 };
  let out = `<svg viewBox="0 0 300 300" role="img" aria-label="This week">`;
  days.forEach((d, i) => {
    const ws = S.workouts.filter(w => w.date === d.date).sort((a, b) => prio[typeOf(a)] - prio[typeOf(b)]);
    const color = ws.length ? `var(--${typeOf(ws[0])})` : 'var(--track)';
    out += `<path d="${arc(cx, cy, R, i * span + gap / 2, (i + 1) * span - gap / 2)}" fill="none" stroke="${color}" stroke-width="20" stroke-linecap="round"/>`;
    const mid = (i + .5) * span, tt = (mid - 90) * Math.PI / 180, lr = R + 28;
    out += `<text class="wk ${d.date === t ? 'now' : ''}" x="${(cx + lr * Math.cos(tt)).toFixed(1)}" y="${(cy + lr * Math.sin(tt)).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${initials[i]}</text>`;
  });
  return out + '</svg>';
}
function previewCard(w, label) {
  const exs = w.exercises.slice(0, 4);
  const body = exs.length
    ? `<ul>${exs.map(e => `<li><b>${esc(e.name || 'Exercise')}</b>${exLine(e) ? ' · ' + esc(exLine(e)) : ''}</li>`).join('')}</ul>${w.exercises.length > 4 ? `<div class="more">+ ${w.exercises.length - 4} more</div>` : ''}`
    : `<ul><li>${esc((w.generalNotes || '').split('\n')[0] || TYPES[typeOf(w)].label)}</li></ul>`;
  return `<button class="card preview" data-act="open" data-id="${w.id}" aria-label="Open ${esc(label)} workout">
    <div class="top"><div><div class="sub">${esc(label)}</div><div class="when">${fmtLong(w.date)}</div></div><span class="tag t-${typeOf(w)}">${esc(TYPES[typeOf(w)].short)}</span></div>${body}</button>`;
}
function viewHome() {
  const t = today(), todays = S.workouts.filter(w => w.date === t), last = S.workouts[0];
  const now = new Date();
  let center;
  const nextDay = last && last.dayNumber != null ? last.dayNumber + 1 : null;
  if (todays[0] && todays[0].dayNumber != null) center = `<div class="big">${todays[0].dayNumber}</div><div class="cap"><b>Day</b> · logged</div>`;
  else if (nextDay != null && !todays.length) center = `<div class="big soft">${nextDay}</div><div class="cap">Day · up next</div>`;
  else if (nextDay != null) center = `<div class="big">${last.dayNumber}</div><div class="cap"><b>Day</b></div>`;
  else center = `<div class="big">${now.getDate()}</div><div class="cap">${MONL[now.getMonth()]}</div>`;

  let action;
  if (todays.length) {
    action = previewCard(todays[0], 'Today') +
      `<div style="text-align:center;margin-top:6px"><button class="link" data-act="add">+ Add another workout</button></div>`;
  } else {
    action = `<button class="btn primary big block" data-act="add">${ICON.plus} Add Today's Workout</button>
      <div class="quick">
        <button class="btn" data-act="quick" data-type="rest" style="--c:var(--rest)"><span class="dot"></span>Rest day</button>
        <button class="btn" data-act="quick" data-type="cardio" style="--c:var(--cardio)"><span class="dot"></span>Cardio</button>
      </div>` + (last ? previewCard(last, 'Last workout') : `<div class="card empty" style="margin-top:18px"><b>Your journal is empty</b>Tap Add Today's Workout to log your first session.</div>`);
  }
  return `<div class="home-top"><div class="app-name">My Gym Journal</div><div class="date">${fmtLong(t)}</div></div>
    <div class="ring-wrap">${ringSVG()}<div class="ring-center">${center}</div></div>
    ${action}
    <button class="row-link" data-act="tab" data-tab="history"><span>View Workout History<small>${S.workouts.length} ${S.workouts.length === 1 ? 'workout' : 'workouts'} logged</small></span>${ICON.chev}</button>`;
}

/* ===================== History ===================== */
function filtered() {
  const qq = F.q.trim().toLowerCase();
  return S.workouts.filter(w => {
    if (F.type !== 'all' && typeOf(w) !== F.type) return false;
    if (F.from && w.date < F.from) return false;
    if (F.to && w.date > F.to) return false;
    if (qq) {
      const hay = [w.date, fmtShort(w.date), fmtLong(w.date), TYPES[typeOf(w)].label, w.generalNotes,
        w.dayNumber != null ? 'day ' + w.dayNumber : '', ...w.exercises.flatMap(e => [e.name, e.notes])].join(' ').toLowerCase();
      if (!hay.includes(qq)) return false;
    }
    return true;
  });
}
function historyListHTML() {
  const list = filtered();
  if (!S.workouts.length) return `<div class="card empty" style="margin-top:16px"><b>No workouts yet</b>Your saved days will show up here, newest first.</div>`;
  if (!list.length) return `<div class="card empty" style="margin-top:16px"><b>Nothing found</b>Try a different word, type or date range.</div>`;
  let html = `<div class="count-line">${list.length} ${list.length === 1 ? 'workout' : 'workouts'}</div>`, cur = '';
  for (const w of list) {
    const d = parseYmd(w.date), m = `${MONL[d.getMonth()]} ${d.getFullYear()}`;
    if (m !== cur) { html += `<div class="month">${m}</div>`; cur = m; }
    const sub = w.exercises.length ? w.exercises.map(e => e.name).filter(Boolean).join(', ') : ((w.generalNotes || '').split('\n')[0] || TYPES[typeOf(w)].label);
    html += `<button class="entry t-${typeOf(w)}" data-act="open" data-id="${w.id}">
      <div class="d"><b>${pad(d.getDate())}</b><span>${MON[d.getMonth()]}</span></div>
      <div class="body"><div class="t">${esc(titleOf(w))}</div><div class="s">${esc(sub)}</div></div>${ICON.chev}</button>`;
  }
  return html;
}
function viewHistory() {
  const chip = (v, label, color) => `<button class="chip" data-act="ftype" data-type="${v}" aria-pressed="${F.type === v}">${color ? `<span class="dot" style="--c:var(--${color})"></span>` : ''}${label}</button>`;
  return `<div class="page-head"><h1 class="page-title">History</h1><button class="icon-btn" data-act="add" aria-label="Add workout">${ICON.plus}</button></div>
    <label class="search">${ICON.search}<input id="q" type="search" placeholder="Search exercise, note or date" value="${esc(F.q)}" autocomplete="off" aria-label="Search workouts"></label>
    <div class="chips">${chip('all', 'All')}${chip('strength', 'Strength', 'strength')}${chip('cardio', 'Cardio', 'cardio')}${chip('rest', 'Rest', 'rest')}${chip('other', 'Other', 'other')}
      <button class="chip" data-act="fdates" aria-pressed="${F.dates || !!(F.from || F.to)}">Dates</button></div>
    <div class="date-filter" id="date-filter" ${F.dates || F.from || F.to ? '' : 'hidden'}>
      <div><label class="lab" for="f-from">From</label><input class="in" id="f-from" type="date" value="${F.from}"></div>
      <div><label class="lab" for="f-to">To</label><input class="in" id="f-to" type="date" value="${F.to}"></div></div>
    <div id="hist-list">${historyListHTML()}</div>`;
}

/* ===================== Settings ===================== */
function viewSettings() {
  const s = S.settings, n = S.workouts.length;
  const last = s.lastBackup ? new Date(s.lastBackup) : null;
  return `<div class="page-head"><h1 class="page-title">Settings</h1></div>
    <div class="card backup">
      <h3>Back up your journal</h3>
      <p>Saves all ${n} ${n === 1 ? 'workout' : 'workouts'} in one small file. Choose “Save to Files” on the next screen, or send it to yourself.</p>
      <div class="stack">
        <button class="btn primary big block" data-act="backup">${ICON.share} Save backup</button>
        <button class="btn block" data-act="restore">${ICON.restore} Restore from backup</button>
      </div>
      <div class="meta">${last ? `Last backup: ${last.getDate()} ${MON[last.getMonth()]} ${last.getFullYear()}` : 'No backup saved yet'}</div>
      <input type="file" id="file" accept=".json,application/json" hidden>
    </div>
    <div class="card">
      <div class="set-block"><div class="set-label">Appearance</div>
        <div class="seg"><button data-act="theme" data-v="dark" aria-pressed="${s.theme === 'dark'}">Dark</button><button data-act="theme" data-v="light" aria-pressed="${s.theme === 'light'}">Light</button></div></div>
      <div class="set-block"><div class="set-label">Weight unit</div>
        <div class="seg"><button data-act="unit" data-v="kg" aria-pressed="${s.unit === 'kg'}">Kilograms</button><button data-act="unit" data-v="lb" aria-pressed="${s.unit === 'lb'}">Pounds</button></div></div>
    </div>
    <div class="card info">
      <h3 style="margin-bottom:8px">Where your data lives</h3>
      <p><b>Only on this device.</b> Your journal is stored privately inside this app on your iPhone. It is not uploaded anywhere and does not sync to other devices.</p>
      <p>Deleting the app or clearing Safari website data erases it, so save a backup now and then. To use the journal on a new phone, restore a backup there.</p>
      <p style="margin-top:12px"><button class="link" data-act="csv" style="padding:0">Export as spreadsheet (CSV)</button></p>
    </div>
    <button class="btn danger block wipe" data-act="wipe">Delete all journal data</button>`;
}

/* ===================== render ===================== */
function renderNav() {
  const item = (t, label) => `<button data-act="tab" data-tab="${t}" ${S.tab === t ? 'aria-current="page"' : ''}>${ICON[t]}<span>${label}</span></button>`;
  $('#nav').innerHTML = item('home', 'Home') + item('history', 'History') + item('settings', 'Settings');
}
function render() {
  const v = S.tab === 'home' ? viewHome() : S.tab === 'history' ? viewHistory() : viewSettings();
  $('#app').innerHTML = v;
  renderNav();
}
function setTab(t) { S.tab = t; render(); window.scrollTo(0, 0); }

/* ===================== Detail ===================== */
function openDetail(id) {
  const w = byId(id); if (!w) return;
  const items = w.exercises.map((ex, i) => {
    const prev = ex.weightKg != null ? prevWeight(ex.name, w.date, w.id) : null;
    let dl = '';
    if (prev) { const d = diffInfo(ex.weightKg, prev.ex.weightKg); dl = `<div class="dl ${d.cls}">${d.text} vs ${fmtShort(prev.date)} (${fmtW(prev.ex.weightKg)})</div>`; }
    return `<li><button class="d-ex" data-act="progress" data-name="${esc(ex.name)}" data-wid="${w.id}"><span class="n">${i + 1}</span>
      <span><div class="nm">${esc(ex.name || 'Exercise')}</div>${exLine(ex) ? `<div class="dt">${esc(exLine(ex))}</div>` : ''}${ex.notes ? `<div class="nt">${esc(ex.notes)}</div>` : ''}${dl}</span>${ICON.chev}</button></li>`;
  }).join('');
  const d = parseYmd(w.date);
  showScreen(`
    <div class="bar"><button class="icon-btn ghost" data-act="close-detail" aria-label="Back">${ICON.back}</button><h2></h2>
      <button class="btn r" style="min-height:44px;padding:0 18px" data-act="edit" data-id="${w.id}">Edit</button></div>
    <div class="scroll"><div class="inner">
      <div class="d-hero"><div class="big">${DAYL[d.getDay()]}<br>${d.getDate()} ${MONL[d.getMonth()]}</div>
        <div class="row"><span class="tag t-${typeOf(w)}">${esc(TYPES[typeOf(w)].label)}</span>${w.dayNumber != null ? `<span class="tag" style="--c:var(--text)">Day ${w.dayNumber}</span>` : ''}</div></div>
      ${w.exercises.length ? `<ul class="d-list">${items}</ul>` : ''}
      ${w.generalNotes ? `<div class="card notes-card" style="margin-top:14px"><h3 style="margin-bottom:6px">Notes</h3>${esc(w.generalNotes)}</div>` : ''}
      ${!w.exercises.length && !w.generalNotes ? `<div class="card empty"><b>Nothing written for this day</b>Tap Edit to add details.</div>` : ''}
      <div class="d-actions">
        <button class="btn line block" data-act="template" data-id="${w.id}">${ICON.copy} Use as template for a new workout</button>
        <button class="btn danger block" data-act="delete" data-id="${w.id}">Delete workout</button>
      </div></div></div>`, 'detail');
}

function openProgress(name) {
  const hist = exerciseHistory(name);
  const withW = hist.filter(h => h.ex.weightKg != null);
  let cmp = '';
  if (withW.length >= 2) {
    const a = withW[0], b = withW[1], d = diffInfo(a.ex.weightKg, b.ex.weightKg);
    cmp = `<div class="cmp"><div><div class="v">${esc(fmtW(a.ex.weightKg))}</div><div class="l">Latest · ${fmtShort(a.date)}</div></div><div class="arrow">${ICON.chev}</div>
      <div><div class="v">${esc(fmtW(b.ex.weightKg))}</div><div class="l">Before · ${fmtShort(b.date)}</div></div><div class="diff ${d.cls}">${d.text}</div></div>`;
  }
  const rows = hist.map(h => `<li><span>${fmtShort(h.date)} ${parseYmd(h.date).getFullYear()}</span><span>${esc(exLine(h.ex) || '—')}</span></li>`).join('');
  showSheet(name || 'Exercise', `${cmp}${hist.length ? `<div class="sub" style="margin:14px 4px 0">Done ${hist.length} ${hist.length === 1 ? 'time' : 'times'}</div><ul class="plist" style="margin-top:8px">${rows}</ul>` : '<div class="empty">No history yet.</div>'}`);
}

/* ===================== Editor ===================== */
const blankEx = () => ({ id: uid(), name: '', weight: '', reps: '', sets: '', perSet: false, setReps: [], notes: '' });
function exToForm(ex) {
  const per = Array.isArray(ex.individualSetReps) && ex.individualSetReps.length > 0;
  return {
    id: uid(), name: ex.name || '', weight: ex.weightKg != null ? String(toDisp(ex.weightKg)) : '',
    reps: ex.defaultReps != null ? String(ex.defaultReps) : '', sets: ex.sets != null ? String(ex.sets) : '',
    perSet: per, setReps: per ? ex.individualSetReps.map(n => (n == null ? '' : String(n))) : [], notes: ex.notes || ''
  };
}
function nextDayNumber() { const l = S.workouts.find(w => w.dayNumber != null); return l ? l.dayNumber + 1 : ''; }

function openEditor(opts = {}) {
  closeSheet();
  if (opts.id) {
    const w = byId(opts.id); if (!w) return;
    E = { mode: 'edit', id: w.id, createdAt: w.createdAt, date: w.date, day: w.dayNumber != null ? String(w.dayNumber) : '', type: typeOf(w),
      notes: w.generalNotes || '', exercises: w.exercises.slice().sort((a, b) => a.order - b.order).map(exToForm), dirty: false, returnTo: opts.returnTo || null };
  } else {
    const base = opts.template ? byId(opts.template) : null;
    E = { mode: 'new', id: uid(), createdAt: Date.now(), date: opts.date || today(), day: String(nextDayNumber()), type: opts.type || (base ? typeOf(base) : 'strength'),
      notes: base ? base.generalNotes || '' : '', exercises: base ? base.exercises.slice().sort((a, b) => a.order - b.order).map(exToForm) : [], dirty: !!base, returnTo: null };
  }
  closeScreen('detail');
  drawEditor();
}
function setBoxesHTML(ex, i) {
  if (!ex.perSet) return '';
  const n = Math.max(0, Math.min(20, int(ex.sets) || 0));
  if (!n) return `<div class="hint">Enter the number of sets to fill in reps for each set.</div>`;
  while (ex.setReps.length < n) ex.setReps.push(ex.setReps.length ? ex.setReps[ex.setReps.length - 1] : ex.reps || '');
  ex.setReps.length = n;
  return `<div class="set-grid">${ex.setReps.map((r, s) => `<div><label class="lab" for="sr-${i}-${s}">Set ${s + 1}</label><input class="in" id="sr-${i}-${s}" inputmode="numeric" data-sr="${s}" data-i="${i}" value="${esc(r)}" placeholder="reps"></div>`).join('')}</div>`;
}
function hintHTML(ex) {
  if (!norm(ex.name)) return '';
  const prev = prevWeight(ex.name, E.date, E.mode === 'edit' ? E.id : null);
  if (!prev) return '';
  let t = `Last time ${esc(fmtW(prev.ex.weightKg))} · ${fmtShort(prev.date)}`;
  const cur = fromDisp(ex.weight);
  if (cur !== null) { const d = diffInfo(cur, prev.ex.weightKg); if (d.cls !== 'same') t += ` &nbsp;<span class="${d.cls}">${d.text}</span>`; else t += ' &nbsp;<span>Same weight</span>'; }
  return t;
}
function exerciseHTML(ex, i, n) {
  return `<div class="ex" data-ex="${i}">
    <div class="ex-top"><div><label class="lab" for="n-${i}">Exercise ${i + 1}</label><input class="in" id="n-${i}" list="ex-names" data-x="name" data-i="${i}" value="${esc(ex.name)}" placeholder="e.g. Machine Chest Press" autocomplete="off" autocapitalize="words"></div>
      <div class="ex-tools" style="align-self:end"><button class="icon-btn" data-act="ex-up" data-i="${i}" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button>
        <button class="icon-btn" data-act="ex-down" data-i="${i}" aria-label="Move down" ${i === n - 1 ? 'disabled' : ''}>${ICON.down}</button>
        <button class="icon-btn" data-act="ex-del" data-i="${i}" aria-label="Remove exercise">${ICON.x}</button></div></div>
    <div class="ex-nums">
      <div><label class="lab" for="w-${i}">Weight (${unit()})</label><input class="in" id="w-${i}" inputmode="decimal" data-x="weight" data-i="${i}" value="${esc(ex.weight)}" placeholder="optional"></div>
      <div><label class="lab" for="r-${i}">Reps</label><input class="in" id="r-${i}" inputmode="numeric" data-x="reps" data-i="${i}" value="${esc(ex.reps)}" placeholder="12"></div>
      <div><label class="lab" for="s-${i}">Sets</label><input class="in" id="s-${i}" inputmode="numeric" data-x="sets" data-i="${i}" value="${esc(ex.sets)}" placeholder="3"></div></div>
    <div class="hint" id="hint-${i}">${hintHTML(ex)}</div>
    <button class="toggle" data-act="perset" data-i="${i}" aria-pressed="${ex.perSet}"><span class="sw"></span>Different reps for each set</button>
    <div id="sets-${i}">${setBoxesHTML(ex, i)}</div>
    <div class="note"><label class="lab" for="x-${i}">Note</label><input class="in" id="x-${i}" data-x="notes" data-i="${i}" value="${esc(ex.notes)}" placeholder="e.g. Last set was hard"></div></div>`;
}
function drawEditor() {
  const prevScroll = $('#editor .scroll')?.scrollTop || 0;
  const isRest = E.type === 'rest';
  const types = ['strength', 'cardio', 'rest', 'other'].map(t => `<button data-act="etype" data-type="${t}" style="--c:var(--${t})" aria-pressed="${E.type === t}">${TYPES[t].short}</button>`).join('');
  showScreen(`
    <div class="bar"><button class="btn" style="min-height:44px;padding:0 16px" data-act="editor-cancel">Cancel</button><h2>${E.mode === 'edit' ? 'Edit workout' : 'New workout'}</h2><span></span></div>
    <div class="scroll"><div class="inner">
      <div class="field-row"><div><label class="lab" for="e-date">Date</label><input class="in" id="e-date" type="date" data-e="date" value="${E.date}"></div>
        <div><label class="lab" for="e-day">Day no.</label><input class="in" id="e-day" inputmode="numeric" data-e="day" value="${esc(E.day)}" placeholder="optional"></div></div>
      <div class="sec"><div class="seg types" role="group" aria-label="Workout type">${types}</div></div>
      ${E.mode === 'new' ? `<div class="sec"><button class="btn line block" data-act="copy-prev">${ICON.copy} Copy a previous workout</button></div>` : ''}
      ${isRest ? '' : `<div class="sec"><div class="sec-title">Exercises</div>
        ${E.exercises.map((ex, i) => exerciseHTML(ex, i, E.exercises.length)).join('')}
        <button class="btn block add-ex" data-act="ex-add">${ICON.plus} Add Exercise</button></div>`}
      <div class="sec"><label class="lab" for="e-notes">${isRest ? 'Notes for the day' : 'Notes for the day (optional)'}</label>
        <textarea class="in" id="e-notes" data-e="notes" placeholder="${isRest ? 'How are you feeling? Anything to remember?' : 'How did it go?'}">${esc(E.notes)}</textarea></div>
      ${E.mode === 'edit' ? `<div class="sec"><button class="btn danger block" data-act="delete" data-id="${E.id}">Delete this workout</button></div>` : ''}
      <datalist id="ex-names">${knownExerciseNames().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    </div></div>
    <div class="foot"><button class="btn primary big block" data-act="save">Save Workout</button></div>`, 'editor');
  const sc = $('#editor .scroll'); if (sc) sc.scrollTop = prevScroll;
}
function refreshHints() { E.exercises.forEach((ex, i) => { const h = $(`#hint-${i}`); if (h) h.innerHTML = hintHTML(ex); }); }

function buildWorkout() {
  const exercises = [];
  E.exercises.forEach(ex => {
    const sets = int(ex.sets), reps = int(ex.reps), w = fromDisp(ex.weight);
    const per = ex.perSet ? ex.setReps.map(int) : [];
    const hasPer = per.some(n => n !== null);
    const empty = !ex.name.trim() && w === null && sets === null && reps === null && !hasPer && !ex.notes.trim();
    if (empty) return;
    exercises.push({ id: ex.id, name: ex.name.trim(), weightKg: w, sets, defaultReps: reps, individualSetReps: ex.perSet && hasPer ? per : null, notes: ex.notes.trim(), order: exercises.length });
  });
  return { id: E.id, date: E.date || today(), dayNumber: int(E.day), workoutType: E.type, generalNotes: E.notes.trim(),
    exercises: E.type === 'rest' ? [] : exercises, createdAt: E.createdAt, updatedAt: Date.now() };
}
async function saveEditor() {
  const w = buildWorkout();
  try { await dbPut('workouts', w); } catch (e) { toast('Could not save. Storage is unavailable.'); return; }
  const i = S.workouts.findIndex(x => x.id === w.id);
  if (i >= 0) S.workouts[i] = w; else S.workouts.push(w);
  sortWorkouts();
  const back = E.returnTo; E = null;
  closeScreen('editor'); closeSheet();
  render(); toast('Workout saved');
  if (back) openDetail(w.id);
}
async function cancelEditor() {
  if (E.dirty) {
    const ok = await confirmBox('Discard changes?', 'Your changes to this workout have not been saved.', 'Discard');
    if (!ok) return;
  }
  const back = E.mode === 'edit' && E.returnTo ? E.id : null;
  E = null; closeScreen('editor');
  if (back && byId(back)) openDetail(back);
}
function openCopyPicker() {
  const list = S.workouts.filter(w => w.exercises.length || w.generalNotes);
  if (!list.length) { showSheet('Copy a previous workout', '<div class="empty"><b>Nothing to copy yet</b>Save a workout first, then reuse it here.</div>'); return; }
  showSheet('Copy a previous workout', list.map(w => {
    const d = parseYmd(w.date);
    return `<button class="entry t-${typeOf(w)}" data-act="pick-copy" data-id="${w.id}"><div class="d"><b>${pad(d.getDate())}</b><span>${MON[d.getMonth()]}</span></div>
      <div class="body"><div class="t">${esc(titleOf(w))}</div><div class="s">${esc(w.exercises.map(e => e.name).filter(Boolean).join(', ') || 'Notes only')}</div></div>${ICON.chev}</button>`;
  }).join(''));
}

/* ===================== Backup / restore / CSV ===================== */
function buildBackup() {
  return { app: 'my-gym-journal', version: 1, exportedAt: new Date().toISOString(), settings: { unit: S.settings.unit }, workouts: S.workouts };
}
function download(file) {
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function shareOrDownload(file, title) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return true; }
    catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  download(file); return true;
}
async function doBackup() {
  const file = new File([JSON.stringify(buildBackup(), null, 2)], `gym-journal-backup-${today()}.json`, { type: 'application/json' });
  const ok = await shareOrDownload(file, 'My Gym Journal backup');
  if (ok) { S.settings.lastBackup = Date.now(); saveSettings(); if (S.tab === 'settings') render(); toast('Backup ready'); }
}
function csvCell(v) { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }
async function doCSV() {
  const rows = [['Date', 'Day', 'Type', 'Exercise', 'Weight (kg)', 'Sets', 'Reps', 'Exercise notes', 'Day notes']];
  for (const w of [...S.workouts].reverse()) {
    if (!w.exercises.length) rows.push([w.date, w.dayNumber ?? '', TYPES[typeOf(w)].label, '', '', '', '', '', w.generalNotes]);
    for (const ex of w.exercises) rows.push([w.date, w.dayNumber ?? '', TYPES[typeOf(w)].label, ex.name, ex.weightKg ?? '', ex.sets ?? '',
      Array.isArray(ex.individualSetReps) && ex.individualSetReps.length ? ex.individualSetReps.join('/') : (ex.defaultReps ?? ''), ex.notes, w.generalNotes]);
  }
  const text = '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  await shareOrDownload(new File([text], `gym-journal-${today()}.csv`, { type: 'text/csv' }), 'My Gym Journal (CSV)');
}
function normWorkout(w) {
  if (!w || typeof w.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(w.date)) return null;
  const exs = Array.isArray(w.exercises) ? w.exercises : [];
  return {
    id: typeof w.id === 'string' && w.id ? w.id : uid(), date: w.date, dayNumber: int(w.dayNumber),
    workoutType: TYPES[w.workoutType] ? w.workoutType : 'other', generalNotes: String(w.generalNotes || ''),
    exercises: exs.filter(e => e && typeof e === 'object').map((e, i) => ({
      id: typeof e.id === 'string' && e.id ? e.id : uid(), name: String(e.name || ''), weightKg: num(e.weightKg), sets: int(e.sets), defaultReps: int(e.defaultReps),
      individualSetReps: Array.isArray(e.individualSetReps) && e.individualSetReps.length ? e.individualSetReps.map(int) : null, notes: String(e.notes || ''), order: Number.isFinite(e.order) ? e.order : i })),
    createdAt: Number.isFinite(w.createdAt) ? w.createdAt : Date.now(), updatedAt: Number.isFinite(w.updatedAt) ? w.updatedAt : Date.now()
  };
}
async function handleRestoreFile(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { return dialog({ title: 'Could not read that file', text: 'Choose a backup file saved from My Gym Journal (it ends in .json).', actions: [{ label: 'OK', value: true, cls: 'primary' }] }); }
  const raw = Array.isArray(data) ? data : data && Array.isArray(data.workouts) ? data.workouts : null;
  const list = raw ? raw.map(normWorkout).filter(Boolean) : [];
  if (!raw || (!list.length && raw.length)) return dialog({ title: 'Not a journal backup', text: 'This file does not contain any workouts I can read.', actions: [{ label: 'OK', value: true, cls: 'primary' }] });
  const have = S.workouts.length;
  const choice = await dialog({
    title: `Restore ${list.length} ${list.length === 1 ? 'workout' : 'workouts'}?`,
    text: `You have ${have} ${have === 1 ? 'workout' : 'workouts'} now. “Replace” swaps your journal for the backup. “Add missing” keeps what you have and only adds workouts you don't already have.`,
    actions: [{ label: 'Replace my journal', value: 'replace', cls: 'danger' }, { label: 'Add missing workouts', value: 'merge', cls: 'primary' }, { label: 'Cancel', value: null }]
  });
  if (!choice) return;
  try {
    if (choice === 'replace') {
      await dbReplaceAll(list); S.workouts = list;
      if (data && data.settings && ['kg', 'lb'].includes(data.settings.unit)) { S.settings.unit = data.settings.unit; saveSettings(); }
      toast(`Restored ${list.length} workouts`);
    } else {
      const ids = new Set(S.workouts.map(w => w.id)), add = list.filter(w => !ids.has(w.id));
      await dbAddMany(add); S.workouts.push(...add);
      toast(add.length ? `Added ${add.length} ${add.length === 1 ? 'workout' : 'workouts'}` : 'Nothing new to add');
    }
    sortWorkouts(); render();
  } catch (e) { toast('Restore failed. Nothing was changed.'); }
}
async function wipeAll() {
  const ok = await dialog({
    title: 'Delete everything?', text: 'This permanently removes every workout from this device. Save a backup first if you might want them back.',
    requireWord: 'DELETE', actions: [{ label: 'Delete all data', value: true, cls: 'danger', needsWord: true }, { label: 'Cancel', value: false }]
  });
  if (!ok) return;
  await dbReplaceAll([]); S.workouts = []; render(); toast('Journal deleted');
}

/* ===================== events ===================== */
async function deleteWorkout(id) {
  const w = byId(id); if (!w) return;
  const ok = await confirmBox('Delete this workout?', `${fmtLong(w.date)} will be permanently removed. This cannot be undone.`, 'Delete workout');
  if (!ok) return;
  await dbDel('workouts', id);
  S.workouts = S.workouts.filter(x => x.id !== id);
  E = null; closeScreen('editor'); closeScreen('detail'); render(); toast('Workout deleted');
}
async function quickLog(type) {
  const w = { id: uid(), date: today(), dayNumber: null, workoutType: type, generalNotes: '', exercises: [], createdAt: Date.now(), updatedAt: Date.now() };
  const n = nextDayNumber(); if (n !== '') w.dayNumber = n;
  await dbPut('workouts', w); S.workouts.push(w); sortWorkouts(); render(); toast(type === 'rest' ? 'Rest day logged' : 'Cardio logged');
}

const handlers = {
  tab: el => setTab(el.dataset.tab),
  add: () => openEditor(),
  quick: el => quickLog(el.dataset.type),
  open: el => openDetail(el.dataset.id),
  'close-detail': () => closeScreen('detail'),
  edit: el => openEditor({ id: el.dataset.id, returnTo: 'detail' }),
  template: el => openEditor({ template: el.dataset.id }),
  delete: el => deleteWorkout(el.dataset.id),
  progress: el => openProgress(el.dataset.name),
  'sheet-close': closeSheet,
  ftype: el => { F.type = el.dataset.type; render(); },
  fdates: () => { F.dates = !F.dates; if (!F.dates) { F.from = ''; F.to = ''; } render(); },
  theme: el => { S.settings.theme = el.dataset.v; applyTheme(); saveSettings(); render(); },
  unit: el => { S.settings.unit = el.dataset.v; saveSettings(); render(); },
  backup: doBackup,
  restore: () => $('#file').click(),
  csv: doCSV,
  wipe: wipeAll,
  save: saveEditor,
  'editor-cancel': cancelEditor,
  etype: el => { E.type = el.dataset.type; E.dirty = true; drawEditor(); },
  'copy-prev': openCopyPicker,
  'pick-copy': el => {
    const src = byId(el.dataset.id); if (!src) return;
    E.type = typeOf(src); E.notes = src.generalNotes || '';
    E.exercises = src.exercises.slice().sort((a, b) => a.order - b.order).map(exToForm); E.dirty = true;
    closeSheet(); drawEditor(); toast('Copied. Change anything you like.');
  },
  'ex-add': () => { E.exercises.push(blankEx()); E.dirty = true; drawEditor(); const f = $$('[data-x="name"]').pop(); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); } },
  'ex-del': el => { E.exercises.splice(+el.dataset.i, 1); E.dirty = true; drawEditor(); },
  'ex-up': el => { const i = +el.dataset.i; if (i > 0) { [E.exercises[i - 1], E.exercises[i]] = [E.exercises[i], E.exercises[i - 1]]; E.dirty = true; drawEditor(); } },
  'ex-down': el => { const i = +el.dataset.i; if (i < E.exercises.length - 1) { [E.exercises[i + 1], E.exercises[i]] = [E.exercises[i], E.exercises[i + 1]]; E.dirty = true; drawEditor(); } },
  perset: el => {
    const i = +el.dataset.i, ex = E.exercises[i]; ex.perSet = !ex.perSet; E.dirty = true;
    if (ex.perSet) ex.setReps = []; el.setAttribute('aria-pressed', ex.perSet);
    $(`#sets-${i}`).innerHTML = setBoxesHTML(ex, i);
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && handlers[el.dataset.act]) handlers[el.dataset.act](el, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { F.q = t.value; $('#hist-list').innerHTML = historyListHTML(); return; }
  if (t.id === 'f-from' || t.id === 'f-to') { F[t.id === 'f-from' ? 'from' : 'to'] = t.value; $('#hist-list').innerHTML = historyListHTML(); return; }
  if (!E) return;
  if (t.dataset.e) { E[t.dataset.e] = t.value; E.dirty = true; if (t.dataset.e === 'date') refreshHints(); return; }
  if (t.dataset.x) {
    const i = +t.dataset.i, ex = E.exercises[i]; ex[t.dataset.x] = t.value; E.dirty = true;
    if (t.dataset.x === 'sets' && ex.perSet) $(`#sets-${i}`).innerHTML = setBoxesHTML(ex, i);
    if (t.dataset.x === 'name' || t.dataset.x === 'weight') { const h = $(`#hint-${i}`); if (h) h.innerHTML = hintHTML(ex); }
    return;
  }
  if (t.dataset.sr !== undefined) { E.exercises[+t.dataset.i].setReps[+t.dataset.sr] = t.value; E.dirty = true; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'file' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; handleRestoreFile(f); }
});

/* ===================== start ===================== */
(async function init() {
  const load = async () => {
    S.workouts = (await dbAll('workouts')).map(normWorkout).filter(Boolean);
    const m = (await dbAll('meta')).find(r => r.key === 'settings');
    if (m && m.value) Object.assign(S.settings, m.value);
  };
  // Safari sometimes fails the very first IndexedDB open after launch, so try a few times.
  let lastErr = null;
  for (let i = 0; i < 5; i++) {
    try { db = await openDB(); await load(); lastErr = null; break; }
    catch (e) { lastErr = e; try { db && db.close(); } catch (_) {} db = null; await new Promise(r => setTimeout(r, 300 * (i + 1))); }
  }
  if (lastErr) {
    try { localStorage.setItem('gj-t', '1'); localStorage.removeItem('gj-t'); useLS = true; await load(); }
    catch (e2) {
      const why = esc((lastErr && (lastErr.name + ': ' + lastErr.message)) || 'unknown error');
      $('#app').innerHTML = `<div class="card empty" style="margin-top:60px"><b>Storage is not available</b>Your browser blocked saving data for this site. Close other Private tabs, then try again.
        <p class="sub" style="margin-top:10px">Details: ${why}</p><button class="btn primary block" style="margin-top:16px" onclick="location.reload()">Try again</button></div>`;
      return;
    }
  }
  // If a previous visit had to use the fallback, move that data into the main database.
  if (!useLS) {
    const old = LS.get('gj-workouts').map(normWorkout).filter(Boolean);
    if (old.length) {
      try {
        const ids = new Set(S.workouts.map(w => w.id)), add = old.filter(w => !ids.has(w.id));
        await dbAddMany(add); S.workouts.push(...add); localStorage.removeItem('gj-workouts');
      } catch (_) {}
    }
  }
  sortWorkouts(); applyTheme(); render();
  if (useLS) toast('Using basic storage. Save a backup now and then.');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
