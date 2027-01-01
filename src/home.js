// Начален екран: днешната тренировка и плочките
import { arm } from './remind.js';
import { KIT } from './info.js';
import * as J from './log.js';
import * as B from './body.js';
import * as C from './charts.js';
import * as R from './repeat.js';
import { $, S, el, st, store, today, todayRep, user } from './state.js';
import { thumb } from './stage.js';
import { go, press, tab } from './nav.js';
import { later, training } from './player.js';
import { kcalText } from './done.js';
import { DAYS, dm, iso } from './diary.js';
import { bg1, drawBody, myair, stamp, withings } from './health.js';
import { WHY, why } from './sync.js';
import { stuck } from './auto.js';

let kindDay = J.dayOf(Date.now()); // ако приложението стои отворено до другия ден, предложението се обновява
export function drawHome() {
  arm();
  const nd = J.dayOf(Date.now());
  if (nd !== kindDay && !st.playing) {
    kindDay = nd;
    st.kind = today().kind;
  }
  for (const b of document.querySelectorAll('[data-kit]')) press(b, st.kit.includes(b.dataset.kit));
  press($('nokit'), !st.kit.length);
  for (const b of document.querySelectorAll('[data-min]')) press(b, +b.dataset.min === st.minutes);
  for (const b of document.querySelectorAll('[data-level]')) press(b, b.dataset.level === st.level);
  $('levelnote').textContent =
    st.level === 'easy' ? '30 секунди работа и 30 секунди почивка.' : '40 секунди работа и 20 секунди почивка.';
  for (const b of document.querySelectorAll('[data-kind]')) press(b, b.dataset.kind === st.kind);
  $('kitblock').hidden = $('levelblock').hidden = st.kind === 'tai';
  drawNow();
  drawTiles();
  $('bpnote').hidden = !B.bpHigh(st.health, Date.now());
  $('bpnote').textContent =
    'Последното ви кръвно в Withings е 160/100 или по-високо. Измерете го пак в покой. Докато не говорите с лекар, изберете леката програма и не задържайте дъха си.';
  $('acct').hidden = !user;
  if (user) $('who').textContent = user.email || user.name;
}
const TODAY = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'],
  MONTH = [
    'януари',
    'февруари',
    'март',
    'април',
    'май',
    'юни',
    'юли',
    'август',
    'септември',
    'октомври',
    'ноември',
    'декември',
  ],
  SHORT = { power: 'Сила', tai: 'Тай Чи', walk: 'Ходене', rest: 'Почивка' };
/** Днешната тренировка и седмицата: какво е по програма и какво е направено. */
function drawNow() {
  const now = Date.now(),
    d = new Date(now),
    w = J.week(st.log, now),
    t = today(),
    dn = J.dayOf(now),
    did = J.live(st.log).some((e) => e.kind !== 'walk' && J.dayOf(e.id) === dn),
    day = TODAY[d.getDay()],
    rep = todayRep(),
    x = rep && rep.kind === st.kind ? rep : st;
  $('nowday').textContent = `${day[0].toUpperCase()}${day.slice(1)}, ${d.getDate()} ${MONTH[d.getMonth()]}`;
  $('nowhead').textContent = `${x.kind === 'tai' ? 'Лека Тай\u00a0Чи' : 'Силова'}, ${x.minutes}\u00a0мин`;
  $('nowsub').textContent =
    x.kind === 'tai'
      ? 'Без уреди, със стол или стена наблизо'
      : `${x.level === 'easy' ? 'Леко' : 'Умерено'}, ${x.kit.length ? x.kit.map((k) => KIT[k].toLowerCase()).join(', ') : 'без уреди'}`;
  $('repoff').hidden = x === st;
  $('kindnote').textContent =
    did && t.kind === st.kind && !/вече/.test(t.text)
      ? 'Днес вече тренирахте. Ако искате, може още веднъж.'
      : t.kind === st.kind
        ? t.text
        : '';
  $('kindnote').hidden = !$('kindnote').textContent;
  if (S) {
    $('startnow').disabled = false;
    $('startnow').textContent = 'Започни';
    $('pic').src = thumb(x.kind === 'tai' ? 'tcMane' : x.kit.includes('db') ? 'lateral' : 'splitSquat');
  }
  const a = J.assess(w),
    days = DAYS.map((_, i) => J.addDays(w.start, i)),
    doneKind = (x) => ['power', 'tai', 'walk'].find((k) => w.items.some((e) => e.kind === k && J.dayOf(e.id) === x)),
    plan =
      st.prog || st.reps.length ? days.map((x, i) => R.repOn(st.reps, R.ymd(x))?.kind ?? st.prog?.days[i]) : undefined,
    need = st.prog && plan.filter((k) => k !== 'rest').length,
    n = days.filter(doneKind).length,
    k = kcalText(w.mm);
  $('week').textContent = a.text;
  $('weeksum').textContent =
    [
      st.prog
        ? n >= need
          ? 'Планът за седмицата е изпълнен'
          : `Активни дни: ${n} от ${need} по програмата`
        : `Активни дни: ${n}`,
      w.sec ? `${Math.round(w.sec / 60)} мин` : '',
      w.mm ? k : '',
    ]
      .filter(Boolean)
      .join(', ') + '.';
  $('homedays').replaceChildren(
    ...days.map((x, i) => {
      const f = doneKind(x),
        p = f ?? plan?.[i],
        c = el('span', x === dn ? 'now' : '', DAYS[i]),
        b = el('b', f ? `did ${f}` : '', !p || p === 'rest' ? '–' : { power: 'Сила', tai: 'Тай', walk: 'Ход' }[p]);
      b.setAttribute('aria-label', f ? `${SHORT[f]}, направено` : p ? `${SHORT[p]}, по програма` : 'без тренировка');
      c.append(b);
      return c;
    }),
  );
}
export const hm = (m) => `${Math.floor(m / 60)} ч ${m % 60} мин`,
  DAY = 864e5,
  dayIso = (now, back) => {
    const d = new Date(now);
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - back));
  };
/** „днес“, „вчера“ или датата, за да личи кога данните са стари. */
const ago = (d, now) =>
  d === dayIso(now, 0) ? 'днес' : d === dayIso(now, 1) ? 'вчера' : `на ${d.slice(8)}.${d.slice(5, 7)}`;
function tile(name, note, big, body, to) {
  const b = el('button', 'card tile'),
    h = el('span', 'hd');
  h.append(el('b', '', name), el('span', 's', note));
  b.append(h, el('span', 'big', big));
  if (body?.svg) {
    const g = el('span');
    g.innerHTML = body.svg;
    b.append(g);
  }
  if (body?.text) b.append(el('span', 's', body.text));
  b.onclick = () => tab(to);
  return b;
}
/** Плочките: само източниците, за които има данни. По-старо от 14 дни се показва с датата си, без графика. */
function drawTiles() {
  const now = Date.now(),
    w = J.week(st.log, now),
    out = [],
    h = st.health,
    last14 = (back) => Array.from({ length: 14 }, (_, i) => dayIso(now, 13 - i + back)),
    old = (d) => d < dayIso(now, 14),
    OLD = { text: 'Няма по-нови данни.' };
  const wk = [5, 4, 3, 2, 1, 0].map((i) => J.week(st.log, J.addDays(w.start, -7 * i)));
  out.push(
    tile(
      'Движение',
      'тази седмица',
      `${w.minutes} от ${J.GOAL.minutes} мин`,
      wk.slice(0, 5).some((x) => x.minutes)
        ? {
            svg: C.bars(
              wk.map((x) => [x.minutes, `Седмица от ${dm(x.start)}: ${x.minutes} мин`]),
              ['преди 5 седмици', 'сега'],
              `Минути ходене и Тай Чи за последните 6 седмици: ${wk.map((x) => x.minutes).join(', ')}`,
            ),
          }
        : { text: 'Ходене и Тай Чи. Тук ще виждате и предишните седмици.' },
      'log',
    ),
  );
  const kg = h.kg.at(-1),
    b = B.bmi(st.kg, st.cm),
    bt = b ? `ИТМ ${bg1(b)}` : '',
    kgAt = store.get('kgAt', 0);
  if (st.kg) {
    const p = h.kg.filter((r) => r[0] > now - 92 * DAY),
      when = kgAt ? ago(iso(kgAt), now) : '';
    out.push(
      tile(
        'Тегло',
        [when, bt].filter(Boolean).join(', '),
        `${bg1(st.kg)} кг`,
        kg && p.length > 1
          ? {
              svg: C.line(
                p.map((r) => [r[0], r[1], `${dm(r[0])}: ${bg1(r[1])} кг`]),
                [dm(p[0][0]), dm(p.at(-1)[0])],
                `Тегло от ${dm(p[0][0])} до ${dm(p.at(-1)[0])}: от ${bg1(p[0][1])} до ${bg1(p.at(-1)[1])} кг`,
                ' кг',
              ),
            }
          : { text: b ? '' : 'Добавете и височина, за да се изчисли индексът на телесната маса.' },
        'vitals',
      ),
    );
  } else
    out.push(
      tile('Тегло', '', 'Няма записано', { text: 'Въведете тегло и височина. Нужни са за калориите.' }, 'vitals'),
    );
  const bp = h.bp.at(-1);
  if (bp) {
    const p = h.bp.filter((r) => r[0] > now - 60 * DAY).slice(-10);
    out.push(
      tile(
        'Кръвно налягане',
        [ago(iso(bp[0]), now), bp[3] ? `пулс ${bp[3]}` : ''].filter(Boolean).join(', '),
        `${bp[1]}/${bp[2]}`,
        p.length > 1
          ? {
              svg: C.ranges(
                p.map((r) => [r[1], r[2], `${dm(r[0])}: ${r[1]}/${r[2]}`]),
                [dm(p[0][0]), dm(p.at(-1)[0])],
                `Последните ${p.length} измервания: ${p.map((r) => `${r[1]}/${r[2]}`).join(', ')}`,
              ),
            }
          : old(iso(bp[0]))
            ? OLD
            : null,
        'vitals',
      ),
    );
  }
  const nights = (rows, back) => {
    const m = new Map(rows.map((r) => [r[0], r[1]]));
    return last14(back).map((d) => [
      m.get(d) ?? null,
      m.has(d) ? `${d.slice(8)}.${d.slice(5, 7)}: ${hm(m.get(d))}` : '',
    ]);
  };
  const many = (x) => x.filter((v) => v[0]).length > 1,
    aria = (x) =>
      `Последните 14 дни: ${x
        .map((v) => v[1])
        .filter(Boolean)
        .join('; ')}`;
  const sl = h.sleep.at(-1);
  if (sl) {
    const x = nights(h.sleep, 0);
    out.push(
      tile(
        'Сън',
        [sl[0] === dayIso(now, 0) ? 'тази нощ' : ago(sl[0], now), sl[5] ? `оценка ${sl[5]}` : '']
          .filter(Boolean)
          .join(', '),
        hm(sl[1]),
        old(sl[0]) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'днес'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  const ar = st.air.nights.at(-1);
  if (ar) {
    const x = nights(st.air.nights, 1);
    out.push(
      tile(
        'Сън с апарата',
        [`запис от ${ar[0].slice(8)}.${ar[0].slice(5, 7)}`, ar[2] === null ? '' : `AHI ${bg1(ar[2])}`]
          .filter(Boolean)
          .join(', '),
        hm(ar[1]),
        old(ar[0]) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'последно'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  const avg = B.stepsAvg(h, dayIso(now, 0)),
    sd = Object.keys(h.steps)
      .filter((d) => d < dayIso(now, 0))
      .sort()
      .at(-1);
  if (avg !== null) {
    const x = last14(1).map((d) => [
      h.steps[d] ?? null,
      d in h.steps ? `${d.slice(8)}.${d.slice(5, 7)}: ${h.steps[d].toLocaleString('bg')}` : '',
    ]);
    out.push(
      tile(
        'Крачки',
        old(sd) ? `до ${sd.slice(8)}.${sd.slice(5, 7)}` : 'средно на ден',
        avg.toLocaleString('bg'),
        old(sd) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'вчера'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  if (user && !h.at && !st.air.at)
    out.push(
      tile(
        'Още данни',
        '',
        'Свържете уред',
        { text: 'Кръвното, сънят и крачките се появяват тук, ако свържете Withings или myAir.' },
        'vitals',
      ),
    );
  $('tiles').replaceChildren(...out);
  $('upd').hidden = !user || !st.wurl || !(h.at || st.air.at);
  if (!dashBusy) $('dashmsg').textContent = [dashNote || waits(), dashFull ? '' : times()].filter(Boolean).join(' ');
}
const times = () =>
  [st.health.at ? `Withings: ${stamp(st.health.at)}` : '', st.air.at ? `myAir: ${stamp(st.air.at)}` : '']
    .filter(Boolean)
    .join('. ') + '.';
export let dashBusy = false;
let dashNote = '',
  dashFull = false; // съобщението е за ръчно обновяване и стои само
/** Тихото обновяване: само надпис и спрян бутон. */
export function dash(busy, note = '') {
  dashBusy = busy;
  dashNote = note;
  dashFull = false;
  $('refresh').disabled = busy;
  if (busy) $('dashmsg').textContent = 'Обновяване…';
  else {
    drawHome();
    if (!$('vitals').hidden && !$('wget').disabled && !$('airget').disabled) {
      $('wmsg').textContent = $('airmsg').textContent = '';
      drawBody();
    }
  }
}
/** Защо данните вече не се обновяват сами, ако чакат нещо от човека. */
const waits = () =>
  [
    ['w', 'Withings'],
    ['a', 'myAir'],
  ]
    .map(([k, n]) => {
      const e = stuck(k);
      return !e
        ? ''
        : e === 'm-code' || e === 'm-late' || e === 'm-badcode'
          ? 'myAir иска код от имейла. Отворете „Здраве“ и докоснете „Обнови от myAir“.'
          : `${n}: ${why({ message: e })}`;
    })
    .filter(Boolean)
    .join(' ');
/** Един бутон за всички свързани уреди. Ако myAir иска код, отваря екрана, където се въвежда. */
export async function refreshAll() {
  if (dashBusy) return;
  dashBusy = true;
  dashNote = '';
  $('refresh').disabled = true;
  $('dashmsg').textContent = 'Обновяване…';
  const errs = [];
  try {
    if (st.health.at) {
      const e = await withings('data');
      if (e) errs.push(`Withings: ${e}`);
    }
    if (st.air.at) {
      const e = await myair('myair');
      if (e === WHY['m-code']) {
        if (training()) {
          const t = 'myAir иска код от имейла. След тренировката отворете „Здраве“ и докоснете „Обнови от myAir“.';
          errs.push(t);
          later(t);
        } else {
          go('vitals');
          $('aircode').focus();
        }
      } else if (e) errs.push(`myAir: ${e}`);
    }
  } finally {
    dashBusy = false;
    dashNote = errs.join(' ');
    dashFull = !!dashNote;
    $('refresh').disabled = false;
    drawTiles();
  }
}
