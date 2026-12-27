// Вход с Google и синхронизация с Drive
import * as J from './log.js';
import * as B from './body.js';
import * as W from './program.js';
import * as R from './repeat.js';
import * as cloud from './cloud.js';
import * as D from './doc.js';
import { $, loadPrefs, own, setUser, st, store, today, user } from './state.js';
import { go } from './nav.js';
import { drawHome } from './home.js';
import { offerRun } from './player.js';
import { drawDone } from './done.js';
import { dm, drawLog, pad } from './diary.js';
import { drawBody, setDraft } from './health.js';
import { drawProg, ensure } from './week.js';
import { autoRefresh, dropKey } from './auto.js';
import { PAST, SEEN, drawOld, keepLocal, offerOld, past } from './copies.js';

export const WHY = {
  offline: 'Няма връзка с Google. Проверете интернета и опитайте отново.',
  timeout: 'Google не отговори навреме. Промените са запазени на устройството. Опитайте отново след малко.',
  newer:
    'Дневникът ви в Google е записан от по-нова версия. Обновете приложението и на това устройство. Записаното тук се пази и ще се добави след това.',
  denied: 'Входът не беше разрешен.',
  scope: 'Отбележете и достъпа до данните на приложението в Drive. Без него дневникът не може да се пази в профила ви.',
  popup: 'Браузърът спря прозореца на Google. Разрешете изскачащите прозорци и опитайте отново.',
  console:
    'Google още не познава това приложение. Настройката в Google Cloud липсва или още не е влязла в сила. Опитайте отново след няколко минути.',
  nogoogle: 'На този телефон няма услуги на Google. Приложението работи и без вход.',
  android:
    'Android не успя да ви впише. Проверете дали профилът ви в Google е наред в настройките на телефона и опитайте отново.',
  closed: 'Прозорецът на Google беше затворен. Опитайте отново.',
  calscope: 'Отбележете и достъпа до календара, за да се запишат тренировките.',
  other: 'Избрахте друг профил. Излезте от този профил и влезте с другия.',
  'u-empty': 'Поставете адреса на скрипта. Той завършва на /exec.',
  'u-page':
    'Това е адресът за Withings. Тук се поставя адресът на скрипта, който започва с https://script.google.com/ и завършва на /exec.',
  'u-dev': 'Това е пробният адрес. Нужен е този, който завършва на /exec, от „Deploy“, „Manage deployments“.',
  'u-edit': 'Това е адресът на редактора. Нужен е този, който завършва на /exec, от „Deploy“, „Manage deployments“.',
  'u-bad': 'Адресът не е пълен. Трябва да започва с https://script.google.com/ и да завършва на /exec.',
  'w-net':
    'Браузърът не стигна до скрипта. Проверете интернета и дали някоя защита или разширение не спира script.google.com.',
  'w-page':
    'Адресът се отваря, но скриптът не върна данни. Проверете дали достъпът е „Anyone“ и пуснете „setup“ в редактора.',
  'w-slow': 'Скриптът не отговори навреме. Опитайте отново след малко.',
  'w-old':
    'Скриптът е със стария код. Поставете новия, после „Deploy“, „Manage deployments“, молива, „New version“ и „Deploy“.',
  'w-action':
    'Скриптът е със стария код. Поставете новия, после „Deploy“, „Manage deployments“, молива, „New version“ и „Deploy“.',
  'w-server': 'Скриптът спря с грешка. Пуснете „setup“ в редактора, разрешете достъпа и опитайте отново.',
  'w-withings': 'Withings върна грешка. Опитайте отново след малко.',
  'w-owner': 'Скриптът приема само собственика си. Влезте с Google профила, в който е създаден.',
  'w-setup': 'В скрипта липсват ключовете от Withings.',
  'w-login': 'Withings иска ново разрешение. Отворете „Връзка с Withings“ и докоснете „Свържи“.',
  'w-limit': 'Withings ограничи заявките. Опитайте след десет минути.',
  'm-setup': 'В скрипта липсват MYAIR_EMAIL и MYAIR_PASSWORD. Добавете ги в „Project Settings“, „Script properties“.',
  'm-login':
    'myAir не прие имейла или паролата. Проверете ги в „Script properties“, преди да опитате пак, за да не се заключи профилът ви.',
  'm-code': 'myAir ви изпрати код по имейл. Въведете го тук до 5 минути.',
  'm-badcode': 'Кодът не е верен. Проверете го и опитайте пак.',
  'm-late': 'Кодът вече не важи. Докоснете бутона, за да получите нов.',
  'm-limit': 'myAir ограничи заявките. Опитайте след час.',
  'm-locked': 'Профилът ви в myAir е заключен. Отключете го от сайта на myAir.',
  'm-account': 'myAir иска нещо от вас. Влезте в сайта му, приемете новите условия, ако има такива, и опитайте пак.',
  'm-down': 'myAir временно не работи. Опитайте по-късно.',
  'm-changed': 'myAir отговори неочаквано. Вероятно ResMed е променил сайта и връзката трябва да се поправи.',
  expired: 'Входът изтече. Докоснете „Синхронизирай“.',
};
export const why = (e) =>
  (cloud.native && e.message === 'w-owner'
    ? 'Скриптът не прие приложението. Сложете в него новия код и пуснете „New version“, или влезте с профила, в който е създаден.'
    : WHY[e.message]) ?? 'Google не отговори както трябва. Опитайте отново след малко.';
export const SITE = 'https://grainovski.github.io/morning-training/'; // адресът на уеб версията, за връзките от приложението за Android
export let busy = null,
  note = '';
export function drawSync() {
  $('incard').hidden = !cloud.native || !!user;
  $('sync').hidden = $('syncbtn').hidden = !user;
  if (!user) return;
  $('syncbtn').disabled = !!busy;
  const at = store.get('syncAt', 0);
  $('sync').textContent = busy
    ? 'Синхронизиране…'
    : note ||
      (store.get('dirty', false) || !at
        ? 'Има промени, които още не са в профила ви.'
        : `Дневникът е синхронизиран на ${dm(at)} в ${pad(new Date(at).getHours())}:${pad(new Date(at).getMinutes())}.`);
}
/** Всичко, което се пази в Drive. За единичните стойности печели по-новата промяна. */
const ownDoc = () => ({
  log: st.log,
  kg: st.kg,
  kgAt: store.get('kgAt', 0),
  cm: st.cm,
  cmAt: store.get('cmAt', 0),
  prog: st.prog,
  cal: st.cal,
  wurl: st.wurl,
  wurlAt: store.get('wurlAt', 0),
  health: st.health,
  healthOff: store.get('healthOff', 0),
  air: st.air,
  airOff: store.get('airOff', 0),
  reps: st.reps,
});
export const giveDoc = () => D.compose(ownDoc(), st.rest);
export function takeDoc(d) {
  if (!d || typeof d !== 'object') return;
  st.log = J.merge(st.log, Array.isArray(d.log) ? d.log : []);
  for (const [k, ok] of [
    ['kg', B.okKg],
    ['cm', B.okCm],
  ])
    if (ok(d[k]) && (d[k + 'At'] ?? 0) > store.get(k + 'At', 0)) {
      st[k] = d[k];
      store.set(k, d[k]);
      store.set(k + 'At', d[k + 'At']);
    }
  st.reps = R.mergeReps(st.reps, d.reps, Date.now());
  store.set('reps', st.reps);
  const p = W.cleanProgram(d.prog);
  if (p && p.u > (st.prog?.u ?? 0)) {
    st.prog = p;
    store.set('prog', p);
    st.minutes = p.minutes;
    store.set('minutes', p.minutes);
  }
  if (d.cal && typeof d.cal.id === 'string' && (d.cal.at ?? 0) > (st.cal?.at ?? 0)) {
    st.cal = { id: d.cal.id, u: +d.cal.u || 0, at: +d.cal.at };
    store.set('cal', st.cal);
  }
  if ((d.wurl === '' || cloud.BRIDGE.test(d.wurl)) && (d.wurlAt ?? 0) > store.get('wurlAt', 0)) {
    st.wurl = d.wurl;
    store.set('wurl', d.wurl);
    store.set('wurlAt', d.wurlAt);
  }
  const off = Math.max(d.healthOff ?? 0, store.get('healthOff', 0)),
    use = (h) => ((h?.at ?? 0) > off ? h : null);
  store.set('healthOff', off);
  st.health = B.mergeHealth(use(st.health), use(d.health));
  store.set('health', st.health);
  const aoff = Math.max(d.airOff ?? 0, store.get('airOff', 0)),
    useA = (a) => ((a?.at ?? 0) > aoff ? a : null);
  store.set('airOff', aoff);
  st.air = B.mergeAir(useA(st.air), useA(d.air));
  store.set('air', st.air);
}
/** checks: колко пъти след записа да се провери дали друго устройство не е писало в същия момент. */
export function sync(checks = 3) {
  if (busy) return busy;
  note = '';
  busy = exchange(user.sub, checks);
  drawSync();
  return busy;
}
async function exchange(sub, checks) {
  try {
    const seen = await swapDocs(sub);
    if (user?.sub !== sub) return;
    if (checks && seen) recheck(sub, seen, checks - 1);
  } catch (e) {
    note = why(e);
  } finally {
    busy = null;
    drawSync();
    drawHome();
    if (!$('log').hidden) drawLog();
    if (!$('vitals').hidden) drawBody();
    if (!$('done').hidden) drawDone();
    if (!$('prog').hidden) drawProg();
  }
}
/** Чете, обединява и записва. Ако междувременно друго устройство е писало, започва отначало. Връща сумата на записаното. */
async function swapDocs(sub) {
  for (let n = 0; ; n++) {
    const { id, sum, docs } = await cloud.read();
    if (user?.sub !== sub) return;
    for (const d of docs) takeDoc(d);
    if (docs.length) {
      st.rest = D.restOf(docs);
      store.set('rest', st.rest);
    }
    const saved = store.set('log', st.log);
    if (D.tooNew(docs)) throw new Error('newer');
    const doc = giveDoc(),
      sent = JSON.stringify(doc);
    let seen = sum;
    if (docs.length !== 1 || JSON.stringify(docs[0]) !== sent) {
      if (n < 3 && (await cloud.sum()) !== sum) continue;
      if (user?.sub !== sub) return;
      seen = await cloud.write(id, doc);
    }
    if (user?.sub !== sub) return;
    if (saved && JSON.stringify(giveDoc()) === sent) store.set('dirty', false);
    store.set('syncAt', Date.now());
    return seen;
  }
}
let checking = 0;
/** Google Drive няма заключване: ако друго устройство е записало върху нашия запис, обединяваме още веднъж. */
function recheck(sub, seen, checks) {
  clearTimeout(checking);
  const mine = (checking = setTimeout(async () => {
    try {
      if (user?.sub !== sub || busy || !cloud.hasToken()) return;
      if ((await cloud.sum()) !== seen && checking === mine && user?.sub === sub) sync(checks);
    } catch {
      /* следващата синхронизация ще оправи разликата */
    }
  }, 4000));
}
/** Праща промените, ако входът още важи; иначе остават на устройството до „Синхронизирай“. */
export function syncSoon() {
  if (user && cloud.hasToken()) (busy ?? Promise.resolve()).then(sync);
  else quietSync();
}
/** В приложението за Android достъпът се подновява без прозорец, затова дневникът се синхронизира сам. */
export let quieting = null;
export const quietSync = () =>
  (quieting ??=
    cloud.native && user
      ? quiet(user.sub).finally(() => {
          quieting = null;
        })
      : null);
async function quiet(sub) {
  try {
    if (!cloud.hasToken()) {
      await cloud.signIn(user.email, '', true);
      if ((await cloud.me()).sub !== sub || user?.sub !== sub) return cloud.forget();
    }
    await busy;
    await sync();
  } catch {
    /* остава „Има промени“ и бутонът „Синхронизирай“ */
  }
}
export async function login() {
  $('glogin').disabled = true;
  $('loginerr').textContent = '';
  try {
    await cloud.signIn();
    const u = await cloud.me();
    if (cloud.native) keepLocal();
    setUser(u);
    localStorage.setItem('mt.user', JSON.stringify(u));
    loadPrefs();
    await sync();
    st.kind = today().kind;
    drawHome();
    go('home');
    offerRun();
    offerOld();
    autoRefresh();
  } catch (e) {
    cloud.forget();
    $('loginerr').textContent = why(e);
  } finally {
    $('glogin').disabled = false;
  }
}
export async function resync() {
  try {
    if (!cloud.hasToken()) {
      await cloud.signIn(user.email);
      const u = await cloud.me();
      if (u.sub !== user.sub) {
        cloud.forget();
        note = 'Избрахте друг профил. Излезте от този профил и влезте с другия.';
        return drawSync();
      }
    }
    await sync();
    autoRefresh();
  } catch (e) {
    note = why(e);
    drawSync();
  }
}
export function logout() {
  setDraft(null);
  dropKey();
  cloud.forget();
  setUser(null);
  localStorage.removeItem('mt.user');
  loadPrefs();
  go('login');
}
export async function wipe() {
  if (user) {
    try {
      await ensure(st.cal?.id ? cloud.CAL : '');
      await busy;
      await sync(0);
      clearTimeout(checking);
      checking = 0;
      if (note) throw new Error(note);
      if (st.cal?.id) await ensure(cloud.CAL);
      if (st.wurl)
        await Promise.all([
          cloud.bridge(st.wurl, 'disconnect').catch(() => {}),
          st.air.at ? cloud.bridge(st.wurl, 'myairoff').catch(() => {}) : 0,
        ]);
      if (st.cal?.id) await cloud.dropCalendar(st.cal.id);
      await cloud.wipe();
    } catch (e) {
      note = 'Данните не са изтрити. ' + (note || why(e));
      return drawSync();
    }
  }
  const o = past();
  if (o) {
    localStorage.setItem(SEEN, o.key);
    localStorage.removeItem(PAST);
    drawOld();
  }
  const p = 'mt.' + own('');
  for (const k of Object.keys(localStorage)) if (k.startsWith(p)) localStorage.removeItem(k);
  if (user) {
    cloud.forget(true);
    return logout();
  }
  loadPrefs();
  drawHome();
  drawLog();
}
