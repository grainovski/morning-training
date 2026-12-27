// Данните от Withings и myAir се обновяват сами при отваряне и при връщане в приложението.
// Тихо: без прозорци, без смяна на екрана; при неуспех остават последните данни.
import * as cloud from './cloud.js';
import { st, store, user } from './state.js';
import { training } from './player.js';
import { dash, dashBusy } from './home.js';
import { takeAir, takeHealth } from './health.js';
import { quietSync, quieting, syncSoon } from './sync.js';

const MIN = 6e4,
  /** Най-малко време между две тихи четения. myAir е неофициален и може да ограничи честите заявки. */
  GAP = { w: 5 * MIN, a: 30 * MIN },
  /** Чака човека: повторен опит сам би пратил нов код по имейл или би заключил профила. */
  STOP = 'm-setup m-login m-code m-badcode m-late m-locked m-account w-setup w-login w-owner w-action'.split(' '),
  WAIT = { 'w-limit': 15 * MIN, 'm-limit': 120 * MIN, 'm-changed': 720 * MIN, 'm-down': 60 * MIN },
  /** Изобщо не е стигнало до скрипта: следващото отваряне може да опита веднага. */
  FREE = ['offline', 'timeout', 'w-net', 'expired', 'closed', 'popup', 'denied', 'other'];
const at = (k) => (k === 'w' ? st.health.at : st.air.at);

/** Помни последния опит, ръчен или тих; e е кодът на грешката, празен при успех. */
export function mark(k, e = '') {
  if (FREE.includes(e)) return;
  store.set('auto', { ...store.get('auto', {}), [k]: { t: Date.now(), e } });
}
/** Грешката, заради която тихото обновяване чака човека; празно, ако няма. По-ново успешно четене от друго устройство я сваля. */
export function stuck(k) {
  const m = store.get('auto', {})[k];
  return m && STOP.includes(m.e) && at(k) && at(k) < m.t ? m.e : '';
}
function due(k) {
  const now = Date.now(),
    m = store.get('auto', {})[k],
    past = (t) => (t > now ? 0 : t); // сверен назад часовник не бива да спира обновяването
  if (!at(k) || stuck(k)) return false;
  return now - past(at(k)) >= GAP[k] && now - past(m?.t ?? 0) >= Math.max(GAP[k], WAIT[m?.e] ?? 0);
}

// ───────── Ключ за скрипта: браузърът не дава вход с Google без докосване, а ключът чете само тези данни ─────────
const key = () => {
  const k = store.get('bkey', null);
  return k?.url === st.wurl ? k.key : '';
};
export const dropKey = () => store.del('bkey');
/** Взема ключ, докато входът важи. Скрипт със стария код не го познава: тогава се обновява с бутона, както досега. */
export async function getKey() {
  if (cloud.native || !user || !st.wurl || key() || !cloud.hasToken()) return;
  const { sub } = user,
    url = st.wurl;
  try {
    const r = await cloud.bridge(url, 'key');
    if (user?.sub === sub && st.wurl === url && /^\w{32,128}$/.test(r.key)) store.set('bkey', { url, key: r.key });
  } catch {
    /* ще опита при следващото обновяване */
  }
}

let running = false;
export async function autoRefresh() {
  if (running || dashBusy || training() || !user || !st.wurl || !['w', 'a'].some(due)) return;
  running = true;
  const { sub } = user,
    url = st.wurl;
  let shown = false,
    failed = false;
  try {
    if (cloud.native) await (quieting ?? (cloud.hasToken() ? null : quietSync()));
    const signed = cloud.hasToken(),
      k = signed ? '' : key(),
      same = () => user?.sub === sub && st.wurl === url,
      list = ['w', 'a'].filter(due);
    if (!same() || dashBusy || (!signed && !k) || !list.length) return;
    dash(true);
    shown = true;
    await Promise.all(
      list.map(async (x) => {
        try {
          const r = await cloud.bridge(
            url,
            x === 'w' ? 'data' : 'myair',
            ...(x === 'w' ? [st.health.at, st.health.sleepAt] : [0, 0]),
            undefined,
            undefined,
            k,
          );
          if (!same()) return; // междувременно е излязъл или е прекъснал връзката
          // без вход промените не могат да тръгнат към Drive; другите устройства и сами четат тези данни
          if (x === 'w') takeHealth(r, signed);
          else takeAir(r, signed);
          mark(x);
        } catch (e) {
          if (!same()) return;
          failed = true;
          if (k && e.message === 'w-owner') dropKey();
          else mark(x, e.message);
        }
      }),
    );
    if (same() && signed) {
      syncSoon();
      getKey();
    }
  } finally {
    running = false;
    if (shown)
      dash(false, failed && !stuck('w') && !stuck('a') ? 'Сега не успях да обновя всичко. Последните данни:' : '');
  }
}
