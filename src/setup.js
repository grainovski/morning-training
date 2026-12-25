// Избор и съставяне на тренировка
import { INFO, KIT } from './info.js';
import { pickMain, swap, pickSoft, swapSoft, pickTai, swapTai, taiTimeline, timeline, total } from './plan.js';
import { $, el, st, store } from './state.js';
import { thumb } from './stage.js';
import { go } from './nav.js';
import { preview } from './player.js';

export const save = () => {
  for (const k of ['kit', 'minutes', 'level', 'voice']) store.set(k, st[k]);
};
/** Зарежда запазената тренировка, без да променя обичайния избор на човека. */
export function useRep(p) {
  Object.assign(st, {
    rep: p,
    kind: p.kind,
    kit: [...p.kit],
    minutes: p.minutes,
    level: p.level,
    main: [...p.main],
    soft: { ...p.soft },
  });
  drawPlan();
}
export function dropRep() {
  if (!st.rep) return;
  st.rep = null;
  st.kit = store.get('kit', []);
  st.minutes = store.get('minutes', 15);
  st.level = store.get('level', 'mid');
}
export function make() {
  st.soft = pickSoft({ recent: store.get('recentSoft', []) });
  st.main =
    st.kind === 'tai'
      ? pickTai({ minutes: st.minutes, recent: store.get('recentTai', []) })
      : pickMain({ kit: st.kit, minutes: st.minutes, recent: store.get('recent', []) });
  drawPlan();
  go('plan');
}
function drawPlan() {
  const tai = st.kind === 'tai';
  st.tl = tai ? taiTimeline(st) : timeline({ main: st.main, soft: st.soft, kit: st.kit, level: st.level });
  $('plansum').textContent =
    `${Math.round(total(st.tl) / 60)} минути · ${tai ? 'лека Тай Чи програма, дръжте стол или стена наблизо' : st.kit.length ? st.kit.map((k) => KIT[k].toLowerCase()).join(', ') : 'без уреди'}`;
  const box = $('list');
  box.replaceChildren();
  const sec = (title, note, ids, change) => {
    const s = el('section', 'sec'),
      h = el('div', 'sech');
    h.append(el('h2', '', title), el('span', '', note));
    s.append(h);
    const ul = el('ul');
    ids.forEach((id, i) => {
      const li = el('li'),
        im = el('img');
      im.alt = '';
      im.src = thumb(id);
      const t = el('button', 'row');
      const x = el('span', 'txt');
      x.append(el('strong', '', INFO[id].n), el('small', '', INFO[id].m));
      t.append(im, x);
      t.setAttribute('aria-label', `Покажи: ${INFO[id].n}`);
      t.onclick = () => preview(id);
      li.append(t);
      if (change) {
        const b = el('button', 'swap', 'Смени');
        b.setAttribute('aria-label', `Смени: ${INFO[id].n}`);
        b.onclick = () => {
          if (change(id, i) !== false) drawPlan();
        };
        li.append(b);
      }
      ul.append(li);
    });
    s.append(ul);
    box.append(s);
  };
  const part = (p) => st.tl.filter((t) => t.part === p).map((t) => t.id);
  sec('Загрявка', '2 мин', part('Загрявка'));
  if (tai) sec('Чигун и Тай Чи', '2 кръга', st.main, (id, i) => swapTai(st.main, i));
  else {
    sec('Силова част', '2 кръга', st.main, (id, i) => swap(st.main, i, st.kit));
    sec('Тай Чи и равновесие', '2 мин', part('Тай Чи'), (id) => swapSoft(st.soft, id));
  }
  sec('Разтягане', '2 мин', part('Разтягане'));
  $('floornote').hidden = !st.main.some((id) => INFO[id].floor);
}
