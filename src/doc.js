// Файлът в Drive: какво от него не се познава от тази версия и как се връща обратно. Чисти функции.
import { extra } from './keep.js';
import { clean } from './log.js';
import { cleanProgram } from './program.js';
import { cleanRep } from './repeat.js';
/**
 * Версия на записа. Нови полета и видове записи се пазят от старите приложения и не искат промяна тук.
 * Ако се промени смисълът на познато поле, FORMAT се увеличава и се записва и need: по-старите приложения (от 1.12)
 * тогава само четат файла и молят за обновяване, вместо да го презапишат.
 */
export const FORMAT = 3;
const TOP = 'v log kg kgAt cm cmAt prog wurl wurlAt health healthOff air airOff reps'.split(' ');
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x),
  list = (x) => (Array.isArray(x) ? x : []);
export const none = () => ({ top: {}, log: [], reps: [], prog: null });
export const tooNew = (docs) => docs.some((d) => d?.need > FORMAT);
const newest = (rows, key) => {
  const m = new Map();
  for (const r of rows) if (!m.has(r[key]) || r.u > m.get(r[key]).u) m.set(r[key], r);
  return [...m.values()];
};
/** Всичко от файловете, което тази версия не разбира. */
export function restOf(docs) {
  const o = none();
  for (const d of docs) {
    if (!isObj(d)) continue;
    Object.assign(o.top, extra(d, TOP));
    if (d.v > FORMAT) o.top.v = Math.max(d.v, o.top.v ?? 0);
    o.log.push(...list(d.log).filter((e) => isObj(e) && e.id > 0 && Number.isFinite(e.u) && !clean(e)));
    o.reps.push(
      ...list(d.reps).filter((r) => isObj(r) && typeof r.day === 'string' && Number.isFinite(r.u) && !cleanRep(r)),
    );
    if (isObj(d.prog) && Number.isFinite(d.prog.u) && !cleanProgram(d.prog) && d.prog.u > (o.prog?.u ?? 0))
      o.prog = d.prog;
  }
  o.log = newest(o.log, 'id');
  o.reps = newest(o.reps, 'day');
  return o;
}
/** Връща непознатото при познатото; при един и същ запис печели по-новата промяна. */
function join(mine, others, key) {
  const m = new Map(mine.map((e) => [e[key], e]));
  for (const e of others) if (!m.has(e[key]) || e.u > m.get(e[key]).u) m.set(e[key], e);
  return [...m.values()].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
}
export function compose(doc, rest = none()) {
  return {
    v: FORMAT,
    ...rest.top, // тук v е по-голямо, ако файлът е от по-нова версия
    ...doc,
    log: join(doc.log, rest.log, 'id'),
    reps: join(doc.reps, rest.reps, 'day'),
    prog: rest.prog && rest.prog.u > (doc.prog?.u ?? 0) ? rest.prog : doc.prog,
  };
}

// ───────── Резервно копие във файл ─────────
const APP = 'morning-training';
/** Без адреса на скрипта и без календара от версиите до 1.14: те важат за профила, не за дневника. */
export function backup(doc, now) {
  const { wurl, wurlAt, cal, ...rest } = doc;
  // стойности отпреди да се пази датата им: нужна е дата, за да се приемат при връщане
  for (const k of ['kg', 'cm']) if (rest[k] && !rest[k + 'At']) rest[k + 'At'] = 1;
  return { app: APP, saved: now, doc: rest };
}
/** Текстът на файла → { saved, doc } или null, ако не е копие от това приложение. */
export function readBackup(text) {
  let x;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(x) || x.app !== APP || !isObj(x.doc)) return null;
  const { wurl, wurlAt, cal, ...doc } = x.doc;
  return { saved: Number.isFinite(x.saved) ? x.saved : 0, doc };
}
