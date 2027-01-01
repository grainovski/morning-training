// Общото състояние: кой е влязъл, паметта на устройството и предпочитанията
import { INFO } from './info.js';
import * as J from './log.js';
import * as B from './body.js';
import * as W from './program.js';
import * as R from './repeat.js';
import * as cloud from './cloud.js';
import * as D from './doc.js';

export const $ = (id) => document.getElementById(id),
  el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };
export const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('mt.' + k)) ?? d;
  } catch {
    return d;
  }
};
export let user = cloud.enabled ? read('user', null) : null; // влезлият с Google; всеки човек има отделни записи на устройството
export const setUser = (u) => (user = u);
export const own = (k) => (user ? `u.${user.sub}.` : '') + k;
export const store = {
  get: (k, d) => read(own(k), d),
  set(k, v) {
    try {
      localStorage.setItem('mt.' + own(k), JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del: (k) => localStorage.removeItem('mt.' + own(k)),
};
export const st = { main: [], tl: [], i: 0, t: 0, playing: false, shown: null, view: 0 };
export function loadPrefs() {
  Object.assign(st, {
    kit: store.get('kit', []),
    minutes: store.get('minutes', 15),
    level: store.get('level', 'mid'),
    voice: store.get('voice', true),
    music: store.get('music', store.get('voice', true)),
    cheer: store.get('cheer', store.get('voice', true)),
    vol: [1, 2, 3].includes(store.get('vol', 2)) ? store.get('vol', 2) : 2,
    kg: store.get('kg', null),
    cm: store.get('cm', null),
    prog: W.cleanProgram(store.get('prog', null)),
    health: B.cleanHealth(store.get('health', null)),
    air: B.cleanAir(store.get('air', null)),
    remind: store.get('remind', !!store.get('cal', null)?.id), // който е ползвал календара, получава напомнянията на телефона
    wurl: store.get('wurl', ''),
    log: J.merge(store.get('log', []), []),
    reps: R.mergeReps(store.get('reps', []), [], Date.now()),
    rep: null,
    rest: store.get('rest', null) ?? D.none(), // непознатото от по-нова версия
    later: '',
  });
  st.kind = today().kind;
}
/** Предложението за днес: първо почивката след силов ден, после седмичната програма. */
export function today() {
  const now = Date.now(),
    a = J.suggest(st.log, now),
    p = todayRep();
  if (p) {
    const [, m, d] = R.ymd(p.src).split('-');
    return {
      kind: p.kind,
      text: `Повторение на тренировката от ${d}.${m}.${p.kind === 'power' && a.kind === 'tai' && !J.live(st.log).some((e) => e.str && J.dayOf(e.id) === J.dayOf(now)) ? ' Мускулите може още да почиват от предишната силова. Ако усещате умора, отменете я.' : ''}`,
    };
  }
  if (a.kind === 'tai' || !st.prog) return a;
  const k = st.prog.days[(new Date(now).getDay() + 6) % 7];
  return {
    power: { kind: 'power', text: 'По седмичната програма днес е силова тренировка.' },
    tai: { kind: 'tai', text: 'По седмичната програма днес е леката Тай Чи програма.' },
    walk: {
      kind: 'tai',
      text: 'По седмичната програма днес е разходка. Ако искате и друго, направете леката Тай Чи програма.',
    },
    rest: {
      kind: 'tai',
      text: 'По седмичната програма днес е почивка. Ако искате да се раздвижите, изберете леката Тай Чи програма.',
    },
  }[k];
}
/** Запазеното за днес повторение, докато още не е направено. */
export function todayRep() {
  const now = Date.now(),
    p = R.repOn(st.reps, R.ymd(now));
  return p && !J.live(st.log).some((e) => e.kind === p.kind && J.dayOf(e.id) === J.dayOf(now)) ? p : null;
}
loadPrefs();
export let S = null, // 3D сцената, когато е готова
  thumbs = {};
export const setStage = (s) => (S = s);
export const animOf = (id) => INFO[id].use ?? id;
