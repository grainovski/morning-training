// Записаното без вход и резервното копие във файл
import * as J from './log.js';
import * as W from './program.js';
import * as cloud from './cloud.js';
import * as D from './doc.js';
import { $, el, read, st, store, today, user } from './state.js';
import { ask } from './nav.js';
import { drawHome } from './home.js';
import { dm, drawLog, iso } from './diary.js';
import { giveDoc, syncSoon, takeDoc } from './sync.js';

/** Записаното без вход, докато човекът влезе и реши дали да го добави. */
export const PAST = 'mt.old',
  SEEN = 'mt.oldDone';
export const past = () => {
  try {
    const p = JSON.parse(localStorage.getItem(PAST));
    return p && J.live(J.merge([], p.d.log)).length ? p : null;
  } catch {
    return null;
  }
};
let asked = false;
/** Записаното на телефона без вход (и от версиите до 1.7) се предлага за добавяне след входа. */
export function keepLocal() {
  const d = {};
  for (const k of ['log', 'kg', 'kgAt', 'cm', 'cmAt', 'prog', 'reps']) {
    const v = read(k, null);
    if (v !== null) d[k] = v;
  }
  const log = J.live(J.merge([], Array.isArray(d.log) ? d.log : []));
  if (!log.length) return;
  const key = `${log.length}.${Math.max(...log.map((e) => e.u))}`;
  if (localStorage.getItem(SEEN) !== key) localStorage.setItem(PAST, JSON.stringify({ d, key }));
  asked = false;
}
export function drawOld() {
  const p = past(),
    n = p ? J.live(J.merge([], p.d.log)).length : 0;
  $('oldbox').hidden = !p || !user;
  $('oldtext').textContent =
    n === 1
      ? 'На този телефон има 1 запис, направен без вход.'
      : `На този телефон има ${n} записа, направени без вход.`;
}
/** Пита веднъж при отваряне; после бутонът остава в „Дневник“. */
export function offerOld() {
  let p = past();
  if (p && user) {
    const have = new Set(st.log.map((e) => e.id));
    if (J.live(J.merge([], p.d.log)).every((e) => have.has(e.id))) {
      localStorage.setItem(SEEN, p.key);
      localStorage.removeItem(PAST);
      p = null;
    }
  } // вече са в дневника
  drawOld();
  if (!p || !user || asked || !$('ask').hidden) return;
  asked = true;
  if (!p.asked) {
    localStorage.setItem(PAST, JSON.stringify({ ...p, asked: true }));
    ask(`${$('oldtext').textContent} Да добавя ли записаното към вашия дневник?`, addOld, 'Добави', true);
  }
}
export function addOld() {
  const p = past();
  if (!p || !user) return;
  const { log, kg, kgAt, cm, cmAt, prog, reps } = p.d;
  takeDoc({ log, kg, kgAt, cm, cmAt, prog, reps });
  if (!store.set('log', st.log)) return;
  store.set('dirty', true);
  localStorage.setItem(SEEN, p.key);
  localStorage.removeItem(PAST);
  st.kind = today().kind;
  drawOld();
  drawHome();
  drawLog();
  syncSoon();
}
// ───────── Резервно копие във файл ─────────
export const copyNote = (t) => {
  $('bkmsg').textContent = t;
};
export function saveCopy() {
  const now = Date.now(),
    name = `Сутрешна тренировка ${iso(now)}.json`,
    text = JSON.stringify(D.backup(giveDoc(), now));
  copyNote('');
  if (cloud.native) return window.AndroidApp.save(name, text); // отговорът идва в MTapp.saved
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  copyNote('Копието е в папката за изтеглени файлове. В него са и здравните ви данни, затова го пазете.');
}
export async function openCopy(file) {
  if (!file) return;
  const x = file.size < 2e7 ? D.readBackup(await file.text()) : null,
    n = x ? J.live(J.merge([], x.doc.log ?? [])).length : 0;
  if (!x) return copyNote('Това не е копие от „Сутрешна тренировка“.');
  if (D.tooNew([x.doc])) return copyNote('Копието е от по-нова версия. Първо обновете приложението.');
  ask(
    `Копието е от ${dm(x.saved)}.${new Date(x.saved).getFullYear()}, записи в дневника: ${n}. Да го добавя ли към записаното тук?`,
    () => takeCopy(x.doc),
    'Добави',
    true,
  );
}
/** Добавя към сегашното: нищо не се изтрива, а при разлика остава по-новото. */
function takeCopy(doc) {
  const before = J.live(st.log).length,
    p = st.prog,
    untouched = p && JSON.stringify({ ...p, u: 0 }) === JSON.stringify(W.fresh()); // препоръчаната програма се създава сама
  if (untouched && W.cleanProgram(doc.prog)) st.prog = null;
  takeDoc(doc);
  st.prog ??= p;
  st.rest = D.restOf([doc, giveDoc()]);
  store.set('rest', st.rest);
  const ok = store.set('log', st.log);
  store.set('dirty', true);
  st.kind = today().kind;
  drawHome();
  drawLog();
  const n = J.live(st.log).length - before;
  copyNote(
    !ok
      ? 'Паметта на устройството не стигна и копието не е добавено изцяло.'
      : n
        ? `Готово. Добавени записи: ${n}.`
        : 'Готово. Всички записи от копието вече бяха тук.',
  );
  syncSoon();
}
