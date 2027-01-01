// Връзка между бутоните и екраните, и пускане на приложението
import { makeStage } from './scene.js';
import { EX } from './exercises.js';
import { INFO } from './info.js';
import { lead, total } from './plan.js';
import * as W from './program.js';
import * as cloud from './cloud.js';
import { $, S, read, setStage, st, store, todayRep, user } from './state.js';
import { VOL, ac, band, canTalk, hush, tune } from './voice.js';
import { bindDrag, cam, clock, draw, redraw } from './stage.js';
import { ask, go, press, tab } from './nav.js';
import { drawHome, refreshAll } from './home.js';
import { dropRep, make, save, useRep } from './setup.js';
import { enter, leave, offerRun, pause, spent, start, tick } from './player.js';
import { drawDone, finish, repBy, repeat, saveLog, unrepeat } from './done.js';
import { addWalk } from './diary.js';
import { drawBody, myair, setCm, setDraft, setKg, withings, withingsBack } from './health.js';
import { drawProg, setProg } from './week.js';
import { arm, drawRemind, firstAsk, setRemind } from './remind.js';
import { SITE, login, logout, quietSync, resync, syncSoon, wipe } from './sync.js';
import { autoRefresh } from './auto.js';
import { checkVersion, watchWeb, webUpdate } from './update.js';
import { addOld, copyNote, openCopy, saveCopy } from './copies.js';

window.androidBack = () => {
  if (!$('sounds').hidden) {
    $('sounds').hidden = true;
    return true;
  }
  const s = document.body.dataset.screen;
  if (s === 'player') {
    back();
    return true;
  }
  if (!$('ask').hidden) {
    $('ask').hidden = true;
    return true;
  }
  if (s === 'login' && cloud.native && read('nologin', 0)) {
    tab('home');
    return true;
  }
  if (s === 'about') {
    $('aboutback').click();
    return true;
  }
  if (s === 'plan') {
    $('edit').click();
    return true;
  }
  if (['setup', 'done', 'log', 'prog', 'vitals'].includes(s)) {
    tab('home');
    return true;
  }
  return false;
};
function back() {
  if (st.mode === 'preview') return go('plan');
  pause(true);
  $('quit').hidden = false;
  $('quitno').focus();
}

function wire() {
  for (const b of document.querySelectorAll('[data-kit]'))
    b.onclick = () => {
      const k = b.dataset.kit;
      st.kit = st.kit.includes(k) ? st.kit.filter((x) => x !== k) : [...st.kit, k];
      save();
      drawHome();
    };
  $('nokit').onclick = () => {
    st.kit = [];
    save();
    drawHome();
  };
  for (const b of document.querySelectorAll('[data-min]'))
    b.onclick = () => {
      st.minutes = +b.dataset.min;
      save();
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-level]'))
    b.onclick = () => {
      st.level = b.dataset.level;
      save();
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-kind]'))
    b.onclick = () => {
      st.kind = b.dataset.kind;
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-walk]')) b.onclick = () => addWalk(+b.dataset.walk);
  for (const b of document.querySelectorAll('[data-feel]'))
    b.onclick = () => {
      st.done = { ...st.done, feel: +b.dataset.feel, u: Date.now() };
      saveLog([st.done]);
      drawDone();
      drawHome();
      syncSoon();
    };
  $('weekcard').onclick = $('tolog').onclick = () => tab('log');
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => tab(b.dataset.go);
  $('refresh').onclick = refreshAll;
  $('startnow').onclick = () => {
    const p = todayRep();
    if (p && p.kind === st.kind) useRep(p);
    else make();
    start();
  };
  $('change').onclick = () => {
    const p = todayRep();
    if (p && p.kind === st.kind) {
      useRep(p);
      go('plan');
    } else go('setup');
  };
  $('repoff').onclick = () => {
    const p = todayRep();
    if (p) unrepeat(p, () => {});
  };
  $('repgo').onclick = () => {
    const h = repBy(st.done),
      show = () => {};
    if (h) unrepeat(h, show);
    else repeat(st.done, show);
  };
  $('setback').onclick = () => tab('home');
  $('kg1ok').onclick = () => {
    if (setKg('kg1', 'kg1err')) drawDone();
  };
  $('kg2ok').onclick = () => {
    if (setCm() && setKg('kg2', 'kg2err')) {
      drawBody();
      drawHome();
    }
  };
  $('progdef').onclick = () => setProg({ ...W.fresh(), time: st.prog.time });
  $('ptime').onchange = () => ($('ptime').value ? setProg({ time: $('ptime').value }) : drawProg());
  $('pmin').onchange = () => setProg({ minutes: +$('pmin').value });
  $('pwalk').onchange = () => setProg({ walk: +$('pwalk').value });
  $('remgo').onclick = () => setRemind(true);
  $('remoff').onclick = () => setRemind(false);
  $('wurl').oninput = () => {
    setDraft($('wurl').value);
  };
  $('wconn').onclick = () => withings('connect');
  $('wget').onclick = () => withings('data');
  $('airget').onclick = () => myair('myair');
  $('aircodego').onclick = () => myair('myair', $('aircode').value.replace(/\s/g, '') || '0');
  $('airoff').onclick = () =>
    ask('Да изтрия ли данните от myAir от приложението, а имейла и паролата от скрипта?', () => myair('myairoff'));
  $('woff').onclick = () =>
    ask('Да прекъсна ли връзката и да изтрия ли данните от Withings от приложението?', () => withings('disconnect'));
  $('glogin').onclick = login;
  $('logout').onclick = logout;
  $('syncbtn').onclick = resync;
  $('wipe').onclick = () =>
    ask(
      user
        ? 'Да изтрия ли всичко: дневника, програмата, здравните данни и копието в Google Drive? Това не може да се върне.'
        : 'Да изтрия ли дневника, програмата и данните за тялото от това устройство? Това не може да се върне.',
      wipe,
    );
  $('bksave').onclick = saveCopy;
  $('bkopen').onclick = () => $('bkfile').click();
  $('bkfile').onchange = () => {
    const file = $('bkfile').files[0];
    $('bkfile').value = '';
    openCopy(file).catch(() => copyNote('Файлът не можа да се прочете.'));
  };
  $('make').onclick = make;
  $('again').onclick = make;
  $('edit').onclick = () => {
    dropRep();
    drawHome();
    go('setup');
  };
  $('start').onclick = () => start();
  $('back').onclick = back;
  $('play').onclick = () => pause();
  $('home2').onclick = () => tab('home');
  $('fwd').onclick = () => {
    if (st.i + 1 < st.tl.length) {
      st.i++;
      enter();
    } else finish(spent() > total(st.tl) * 0.8);
  };
  $('prev').onclick = () => {
    if (st.phase === 'prep' && st.i) st.i--;
    enter();
  };
  $('quityes').onclick = leave;
  $('quitno').onclick = () => {
    $('quit').hidden = true;
    pause(false);
  };
  const v = () => {
    for (const [k, t] of [
      ['voice', 'Указания'],
      ['cheers', 'Насърчаване'],
      ['music', 'Музика'],
    ]) {
      const on = st[k === 'cheers' ? 'cheer' : k];
      press($(k), on);
      $(k).textContent = `${t}: ${on ? 'да' : 'не'}`;
    }
    for (const b of document.querySelectorAll('[data-vol]')) {
      press(b, +b.dataset.vol === st.vol);
      b.disabled = !st.music;
    }
    $('sound').textContent = st.voice || st.cheer || st.music ? 'Звук' : 'Без звук';
  };
  const flip = (k, after) => () => {
    st[k] = !st[k];
    store.set(k, st[k]);
    v();
    after?.();
  };
  v();
  $('voice').onclick = flip('voice', () => {
    if (!st.voice) hush();
  });
  $('cheers').onclick = flip('cheer', () => {
    if (!st.cheer) $('cheer').hidden = true;
  });
  $('music').onclick = flip('music', () => tune(clock));
  for (const b of document.querySelectorAll('[data-vol]'))
    b.onclick = () => {
      st.vol = +b.dataset.vol;
      store.set('vol', st.vol);
      band?.volume(VOL[st.vol]);
      v();
    };
  $('sound').onclick = () => {
    v();
    $('novoice').hidden = canTalk();
    $('sounds').hidden = false;
    $('soundok').focus();
  };
  $('soundok').onclick = () => {
    $('sounds').hidden = true;
    $('sound').focus();
  };
  $('view').onclick = () => {
    st.view = (st.view + 1) % 4;
    cam.az = st.view * 90;
    redraw();
    $('hint').classList.add('gone');
  };
  addEventListener('keydown', (e) => {
    if ($('player').hidden || (e.target.closest?.('button') && e.code === 'Space')) return;
    if (!$('sounds').hidden) {
      if (e.code === 'Escape') $('soundok').click();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      pause();
    }
    if (e.code === 'ArrowRight' && st.mode === 'run') $('fwd').click();
    if (e.code === 'ArrowLeft' && st.mode === 'run') $('prev').click();
    if (e.code === 'Escape' && $('quit').hidden) back();
  });
  addEventListener('storage', (e) => {
    if (e.key === 'mt.wdone' && e.newValue && user && st.wurl && cloud.hasToken()) withings('data');
  }); // страницата за връщане от Withings е готова
  const V = window.MT_CONFIG;
  $('aver').textContent =
    `Версия ${V.version} от ${new Date(V.released + 'T12:00').toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  let from = 'home';
  for (const b of document.querySelectorAll('[data-about]'))
    b.onclick = () => {
      from = document.body.dataset.screen;
      go('about');
    };
  $('aboutback').onclick = () => (from === 'login' ? go('login') : tab('home'));
  $('oldgo').onclick = addOld;
  $('nologin').hidden = !cloud.native;
  $('nologin').onclick = () => {
    localStorage.setItem('mt.nologin', '1');
    drawHome();
    go('home');
  };
  $('ingo').onclick = () => go('login');
  if (cloud.native) {
    for (const a of document.querySelectorAll('a[href="privacy.html"]')) a.href = SITE + 'privacy.html';
    window.MTapp.returned = withingsBack;
    window.MTapp.notified = drawRemind;
    window.MTapp.saved = (ok) =>
      copyNote(
        ok ? 'Копието е записано. В него са и здравните ви данни, затова го пазете.' : 'Копието не можа да се запише.',
      );
    addEventListener('online', () => {
      quietSync();
      checkVersion();
    });
  }
  addEventListener('online', autoRefresh);
  if (/Android/.test(navigator.userAgent) && !window.AndroidVoice) {
    // бутонът „Назад“ на телефона връща екран, вместо да затваря приложението
    addEventListener('click', () => {
      if (!history.state?.mt) history.pushState({ mt: 1 }, '');
    });
    addEventListener('popstate', () => {
      if (history.state?.mt) return;
      if (window.androidBack()) history.pushState({ mt: 1 }, '');
      else history.back();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
    else {
      redraw();
      webUpdate?.();
      arm();
      if (cloud.native) checkVersion();
      if (document.body.dataset.screen === 'home') drawHome();
      if (cloud.native && user && (store.get('dirty', false) || Date.now() - store.get('syncAt', 0) > 9e5)) quietSync();
      autoRefresh();
    }
  });
}
async function main() {
  drawHome();
  wire();
  go(cloud.enabled && !user && !(cloud.native && read('nologin', 0)) ? 'login' : 'home');
  if (cloud.native) {
    quietSync();
    withingsBack();
    checkVersion();
    firstAsk();
  }
  if (cloud.enabled && !cloud.native) {
    cloud.load().catch(() => {});
    addEventListener('online', () => cloud.load().catch(() => {}));
    watchWeb().catch(() => {});
  }
  autoRefresh();
  const data = window.MT_DATA,
    u8 = Uint8Array.from(atob(data.bin), (c) => c.charCodeAt(0));
  try {
    setStage(await makeStage($('stage'), { meta: data.meta, bin: u8.buffer, tex: data.tex }, { restored: redraw }));
  } catch (e) {
    console.error(e);
    $('make').textContent = $('startnow').textContent = 'Триизмерната графика не е достъпна';
    $('nogl').hidden = false;
    return;
  }
  S.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  bindDrag();
  $('make').disabled = false;
  $('make').textContent = 'Състави тренировка';
  drawHome();
  requestAnimationFrame(draw);
  if (document.body.dataset.screen !== 'login') offerRun();
}
window.MT = {
  st,
  audio: () => ({ ac, band }),
  expire: () => cloud.forget(),
  S: () => S,
  start,
  finish,
  step: (dt) => tick(dt),
  EX,
  lead,
  INFO,
};
main();
