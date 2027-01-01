// Дневник
import * as J from './log.js';
import * as R from './repeat.js';
import { $, el, st } from './state.js';
import { ask } from './nav.js';
import { FEEL, KIND, LVL, kcalText, mins, repBy, repeat, saveLog, unrepeat } from './done.js';
import { ddmm } from './days.js';
import { goals } from './week.js';
import { drawSync, syncSoon } from './sync.js';

export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  pad = (n) => String(n).padStart(2, '0'),
  dm = (t) => {
    const d = new Date(t);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  },
  iso = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
export function drawLog() {
  const now = Date.now(),
    w = J.week(st.log, now),
    a = J.assess(w),
    today = J.dayOf(now);
  $('wtext').textContent = a.text;
  $('wtips').replaceChildren(...a.tips.map((t) => el('p', 'tip', t)));
  goals($('wgoals'), w);
  $('wdays').replaceChildren(
    ...DAYS.map((n, i) => {
      const t = J.addDays(w.start, i),
        k = ['power', 'tai', 'walk'].find((x) => w.items.some((e) => e.kind === x && J.dayOf(e.id) === t)),
        c = el('div', t === today ? 'now' : '', n),
        b = el('b', k ?? '', { power: 'Сила', tai: 'Тай', walk: 'Ход' }[k] ?? '');
      b.setAttribute('aria-label', k ? KIND[k] : 'без тренировка');
      c.append(b);
      return c;
    }),
  );
  $('wdate').max = iso(now);
  if (!$('wdate').value) $('wdate').value = iso(now);
  const box = $('hist');
  box.replaceChildren();
  const weeks = [...new Set(J.live(st.log).map((e) => J.weekOf(e.id)))].sort((x, y) => y - x).slice(0, 26);
  for (const t of weeks) {
    const x = J.week(st.log, t),
      s = el('section', 'sec'),
      h = el('div', 'sech'),
      ul = el('ul');
    h.append(
      el('h2', '', `${dm(t)} до ${dm(J.addDays(t, 6))}`),
      el('span', '', [`${Math.round(x.sec / 60)} мин`, kcalText(x.mm)].filter(Boolean).join(', ')),
    );
    s.append(h);
    if (t !== w.start) s.append(el('p', 'lead', J.assess(x, true).text));
    for (const e of [...x.items].reverse()) {
      const li = el('li', 'ent'),
        d = el('div'),
        b = el('button', '', 'Изтрий');
      d.append(
        el('strong', '', `${DAYS[(new Date(e.id).getDay() + 6) % 7]}, ${dm(e.id)}: ${KIND[e.kind]}`),
        el(
          'small',
          '',
          [
            e.sec ? `${mins(e.sec)} мин` : 'без данни за времето',
            LVL[e.level],
            e.mm ? kcalText(e.mm) : '',
            FEEL[e.feel],
            e.full ? '' : 'непълна',
          ]
            .filter(Boolean)
            .join(', '),
        ),
      );
      b.setAttribute('aria-label', `Изтрий записа от ${dm(e.id)}`);
      b.onclick = () =>
        ask(`Да изтрия ли записа от ${dm(e.id)}?`, () => {
          saveLog([{ id: e.id, u: Date.now(), del: true }]);
          drawLog();
          syncSoon();
        });
      const acts = el('div', 'acts'),
        has = repBy(e),
        can = R.repOf(e, now),
        show = (t) => {
          $('histmsg').textContent = t;
        };
      if (has || can) {
        const q = el('button', '', has ? 'Отмени повторението' : 'Повтори');
        if (!has) q.setAttribute('aria-label', `Повтори тренировката от ${dm(e.id)} следващата седмица`);
        q.onclick = () => (has ? unrepeat(has, show) : repeat(e, show));
        acts.append(q);
        if (has) d.append(el('small', '', `Запазена за ${ddmm(has.day)}`));
      }
      acts.append(b);
      li.append(d, acts);
      ul.append(li);
    }
    s.append(ul);
    box.append(s);
  }
  drawSync();
}
export function addWalk(min) {
  const [y, m, d] = $('wdate').value.split('-').map(Number),
    now = new Date(),
    t = y
      ? new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds()).getTime()
      : NaN;
  if (!(t <= Date.now())) {
    $('walkmsg').textContent = 'Изберете днешен или минал ден.';
    return;
  }
  saveLog([J.walkOf(t, min, Date.now())]);
  drawLog();
  $('walkmsg').textContent = `Добавени са ${min} минути за ${dm(t)}.`;
  syncSoon();
}
