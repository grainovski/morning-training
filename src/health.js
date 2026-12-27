// Здраве: тегло и ръст, Withings и myAir
import * as B from './body.js';
import * as cloud from './cloud.js';
import { $, el, st, store, user } from './state.js';
import { tab } from './nav.js';
import { drawHome, hm } from './home.js';
import { later, training } from './player.js';
import { dm, iso, pad } from './diary.js';
import { ensure } from './week.js';
import { syncSoon, why } from './sync.js';
import { dropKey, getKey, mark } from './auto.js';

export const bg1 = (n) => String(n).replace('.', ',');
function setBody(o, at = Date.now(), dirty = true) {
  for (const [k, v] of Object.entries(o)) {
    st[k] = v;
    store.set(k, v);
    store.set(k + 'At', at);
  }
  if (dirty) store.set('dirty', true);
}
export function setKg(input, msg) {
  const v = Math.round(+$(input).value * 10) / 10;
  if (!B.okKg(v)) {
    $(msg).textContent = 'Въведете тегло между 35 и 250 кг.';
    return false;
  }
  if (v !== st.kg) setBody({ kg: v });
  $(msg).textContent = 'Записано.';
  syncSoon();
  return true;
}
export function setCm() {
  const s = $('cm').value;
  if (!s) return true;
  const v = Math.round(+s);
  if (!B.okCm(v)) {
    $('kg2err').textContent = 'Въведете височина между 120 и 230 см.';
    return false;
  }
  if (v !== st.cm) setBody({ cm: v });
  return true;
}
export function drawBody() {
  if (!['kg2', 'cm'].includes(document.activeElement?.id)) {
    // тихото обновяване не бива да трие това, което човекът въвежда
    $('kg2').value = st.kg ?? '';
    $('cm').value = st.cm ?? '';
  }
  const b = B.bmi(st.kg, st.cm);
  $('bmi').textContent = b ? `Индекс на телесната маса: ${bg1(b)}` : '';
  $('bmitext').textContent = b
    ? `Това е ${B.bmiText(b)}. Числото не различава мускули от мазнини и е по-малко точно за хора над 65 години.`
    : 'Въведете тегло и височина, за да се изчисли индексът на телесната маса.';
  drawAir();
  $('wcard').hidden = !user;
  if (!user) return;
  const h = st.health,
    rows = [],
    kg = h.kg.at(-1),
    bp = h.bp.at(-1),
    ch = B.kgChange(h),
    td = iso(Date.now()),
    avg = B.stepsAvg(h, td);
  if (kg)
    rows.push([
      'Тегло',
      `${bg1(kg[1])} кг`,
      `${dm(kg[0])}${ch ? `, ${ch.diff > 0 ? '+' : ch.diff < 0 ? '−' : ''}${bg1(Math.abs(ch.diff))} кг за ${ch.days} дни` : ''}`,
    ]);
  if (bp) rows.push(['Кръвно налягане', `${bp[1]}/${bp[2]} mmHg`, dm(bp[0])]);
  if (bp?.[3]) rows.push(['Пулс', `${bp[3]} удара в минута`, dm(bp[0])]);
  if (h.steps[td] !== undefined) rows.push(['Крачки днес', h.steps[td].toLocaleString('bg'), '']);
  if (avg !== null) rows.push(['Крачки на ден', avg.toLocaleString('bg'), 'средно за последните 7 дни с данни']);
  const s = B.sleepNow(h, Date.now());
  if (s) {
    const [d, m, deep, light, rem, score] = s.last;
    rows.push([
      'Сън',
      hm(m),
      [d.split('-').reverse().slice(0, 2).join('.'), score && `оценка ${score} от 100`].filter(Boolean).join(', '),
    ]);
    if (deep || rem) rows.push(['Фази на съня', `${hm(deep)} дълбок`, `${hm(rem)} REM, ${hm(light)} лек`]);
    if (s.n > 1) rows.push(['Сън средно', hm(s.avg), `за последните ${s.n} нощи с данни`]);
  }
  $('sleepnote').textContent =
    !h.at || s || sleepErr
      ? ''
      : h.sleepAt
        ? 'Няма скорошни данни за сън. Появяват се, ако часовник или подложка на Withings мери съня ви.'
        : 'За данни за съня обновете скрипта с новия код и докоснете „Обнови данните“.';
  $('health').replaceChildren(...dl(rows));
  $('wget').hidden = $('woff').hidden = !st.wurl;
  if (!st.wurl || !h.at) $('wset').open = true;
  if (document.activeElement !== $('wurl')) $('wurl').value = draft ?? st.wurl;
  if (!$('wmsg').textContent && h.at) $('wmsg').textContent = `Обновено на ${stamp(h.at)}.`;
}
/** Нощите с апарата. Само числата от myAir, без оценка и без съвети за терапията. */
function drawAir() {
  $('acard').hidden = !user || (!st.wurl && !st.air.nights.length);
  const a = B.airNow(st.air, Date.now()),
    rows = [];
  if (a) {
    const [d, m, ahi, leak, score] = a.last,
      day = d.split('-').reverse().slice(0, 2).join('.');
    rows.push(['Време с апарата', hm(m), day]);
    if (ahi !== null) rows.push(['AHI', bg1(ahi), 'събития на час']);
    if (leak !== null) rows.push(['Теч', `${bg1(leak)} л/мин`, '']);
    if (score !== null) rows.push(['Оценка в myAir', `${bg1(score)} от 100`, '']);
    if (a.n > 1)
      rows.push(['Средно', hm(a.min), `${a.ahi === null ? '' : `AHI ${bg1(a.ahi)}, `}последните ${a.n} нощи с данни`]);
  }
  $('air').replaceChildren(...dl(rows));
  $('airoff').hidden = !st.air.at;
  $('airget').textContent = st.air.at ? 'Обнови от myAir' : 'Свържи myAir';
  $('airget').hidden = !st.wurl;
  if (!$('airmsg').textContent)
    $('airmsg').textContent = st.air.at
      ? a
        ? `Обновено на ${stamp(st.air.at)}.`
        : 'Няма нощи с апарата от последните две седмици.'
      : 'Връзката е неофициална и може да спре. Имейлът и паролата за myAir се записват само в скрипта ви, никога тук.';
}
const dl = (rows) =>
  rows.map(([n, v, x]) => {
    const d = el('div'),
      dd = el('dd', '', v);
    if (x) dd.append(el('small', '', x));
    d.append(el('dt', '', n), dd);
    return d;
  });
export const stamp = (t) => {
  const d = new Date(t);
  return `${dm(t)} в ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ───────── Withings ─────────
let sleepErr = false; // скриптът е нов, но Withings не върна съня
/** Записва прочетеното. dirty: да се прати и в Drive. */
export function takeHealth(r, dirty = true) {
  sleepErr = r.sleep === null;
  st.health = B.mergeHealth(st.health, { ...r, sleepAt: Array.isArray(r.sleep) ? r.at : 0 });
  store.set('health', st.health);
  const l = st.health.kg.at(-1);
  if (l && l[0] > store.get('kgAt', 0)) setBody({ kg: l[1] }, l[0], dirty);
  if (B.okCm(r.cm) && (r.cmAt ?? 0) > store.get('cmAt', 0)) setBody({ cm: r.cm }, r.cmAt, dirty);
  if (dirty) store.set('dirty', true);
}
export function takeAir(r, dirty = true) {
  st.air = B.mergeAir(st.air, r);
  store.set('air', st.air);
  if (dirty) store.set('dirty', true);
}
let draft = null; // поставеният, но още незаписан адрес: остава в полето и след грешка
export const setDraft = (v) => (draft = v);
export async function withings(action) {
  let err = '';
  if (action === 'connect') $('wurl').value = draft = cloud.tidy($('wurl').value);
  const url = action === 'connect' ? draft : st.wurl,
    bad = cloud.wrong(url),
    win = action === 'connect' && !cloud.native && cloud.hasToken() && !bad ? open('', '_blank') : null;
  $('wmsg').textContent = 'Свързване…';
  for (const b of ['wconn', 'wget', 'woff']) $(b).disabled = true;
  try {
    if (bad) throw new Error(bad);
    if (action !== 'connect' || cloud.native) await ensure();
    else if (!cloud.hasToken()) {
      await ensure();
      $('wmsg').textContent = 'Входът е подновен. Докоснете „Свържи“ още веднъж.';
      return;
    }
    const r = await cloud.bridge(url, action, st.health.at, st.health.sleepAt);
    if (action === 'connect') {
      if (!/^https:\/\/account\.withings\.com\//.test(r.url) || !r.state) throw new Error('w-old');
      if (!win && !cloud.native) throw new Error('popup');
      localStorage.setItem('mt.withings', JSON.stringify({ url, state: r.state }));
      if (cloud.native) window.AndroidApp.open(r.url);
      else {
        win.opener = null;
        win.location.href = r.url;
      }
      st.wurl = url;
      setDraft(null);
      store.set('wurl', url);
      store.set('wurlAt', Date.now());
      store.set('dirty', true);
      $('wmsg').textContent = cloud.native
        ? 'Разрешете достъпа в браузъра, после докоснете „Към приложението“.'
        : 'Разрешете достъпа в прозореца на Withings, после докоснете „Обнови данните“.';
    } else if (action === 'disconnect') {
      st.wurl = '';
      dropKey();
      setDraft(null);
      st.health = B.empty();
      store.set('wurl', '');
      store.set('wurlAt', Date.now());
      store.set('health', st.health);
      store.set('healthOff', Date.now());
      store.set('dirty', true);
      $('wmsg').textContent = 'Връзката е прекъсната и данните от Withings са изтрити от приложението.';
    } else {
      takeHealth(r);
      mark('w');
      getKey();
      $('wmsg').textContent =
        `Обновено на ${stamp(st.health.at)}.${r.sleep === null ? ' Withings не върна данните за съня. Опитайте по-късно.' : ''}`;
      drawHome();
    }
    syncSoon();
  } catch (e) {
    win?.close();
    err = $('wmsg').textContent = why(e);
    if (action === 'data') mark('w', e.message);
    if (/^[uw]-/.test(e.message) && !['w-limit', 'w-withings'].includes(e.message)) $('wset').open = true;
  } finally {
    for (const b of ['wconn', 'wget', 'woff']) $(b).disabled = false;
    drawBody();
    drawHome();
  }
  return err;
}
export async function myair(action, code) {
  let err = '';
  const all = ['airget', 'airoff', 'aircodego'];
  $('airmsg').textContent = action === 'myair' ? 'Връзка с myAir…' : 'Прекъсване…';
  for (const b of all) $(b).disabled = true;
  try {
    await ensure();
    const r = await cloud.bridge(st.wurl, action, 0, 0, code);
    $('aircode').value = '';
    $('aircodebox').hidden = true;
    if (action === 'myairoff') {
      st.air = B.cleanAir(null);
      store.set('airOff', Date.now());
      store.set('air', st.air);
      store.set('dirty', true);
      $('airmsg').textContent = 'Данните от myAir са изтрити от приложението, а имейлът и паролата от скрипта.';
    } else {
      takeAir(r);
      mark('a');
      getKey();
      $('airmsg').textContent = '';
    }
    syncSoon();
  } catch (e) {
    err = $('airmsg').textContent = why(e);
    if (action === 'myair') mark('a', e.message);
    if (e.message === 'm-code') {
      $('aircodebox').hidden = false;
      $('aircode').focus();
    } else if (e.message !== 'm-badcode') $('aircodebox').hidden = true;
  } finally {
    for (const b of all) $(b).disabled = false;
    drawAir();
    drawHome();
  }
  return err;
}
/** Отговорът от Withings, върнат от браузъра в приложението за Android. */
export async function withingsBack() {
  let r, w;
  try {
    r = JSON.parse(window.AndroidApp.returned() || 'null');
    w = JSON.parse(localStorage.getItem('mt.withings'));
  } catch {
    /* непознат отговор */
  }
  if (!r) return;
  const quiet = training(), // тренировката не се прекъсва; отговорът се вижда накрая
    tell = (t) => {
      $('wmsg').textContent = t;
      if (quiet) later(`Withings: ${t}`);
    };
  if (!quiet) tab('vitals');
  if (!r.code || !w || r.state !== w.state || !cloud.BRIDGE.test(w.url))
    return tell('Връзката не е започната от това приложение или е изтекла. Докоснете „Свържи“ отново.');
  localStorage.removeItem('mt.withings');
  $('wmsg').textContent = 'Свързване…';
  try {
    await cloud.bridge(w.url, 'code', 0, 0, r.code, r.state);
  } catch (e) {
    return tell(e.message === 'w-state' ? 'Заявката е изтекла. Докоснете „Свържи“ отново.' : why(e));
  }
  const err = user && st.wurl ? await withings('data') : '';
  if (quiet) later(`Withings: ${err || 'връзката е готова.'}`);
}
