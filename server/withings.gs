/**
 * Мост между Withings и „Сутрешна тренировка“. Работи във вашия Google акаунт и отговаря само на вас.
 * Project Settings > Script properties: WITHINGS_CLIENT_ID, WITHINGS_CLIENT_SECRET. Ключът стои само там.
 * Deploy > New deployment > Web app: Execute as „Me“, Who has access „Anyone“.
 */
var GOOGLE_CLIENT = '66214747876-u6qscielg88pkqdroc1mlh1p0if395kg.apps.googleusercontent.com', API = 'https://wbsapi.withings.net';
// Withings се връща на тази страница, защото не приема адреса на скрипта. Същият адрес стои в „Registered URLs“ и трябва да съвпада точно.
var CALLBACK = 'https://grainovski.github.io/morning-training/withings.html';
var P = PropertiesService.getScriptProperties();

/** Пуснете веднъж от редактора: дава нужните разрешения. */
function setup() { UrlFetchApp.fetch(API, { muteHttpExceptions: true }); Session.getEffectiveUser().getEmail(); Logger.log('Готово. Сега: Deploy > New deployment > Web app.'); }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function page(t) { return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width"><p style="font:20px sans-serif;padding:24px">' + t + '</p>').setTitle('Сутрешна тренировка'); }

/** Само собственикът на скрипта, влязъл през приложението, получава данни. */
function isOwner(token) {
  if (typeof token !== 'string' || !/^[\w.\-]{20,4096}$/.test(token)) return false;
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return false; var i = JSON.parse(r.getContentText()), me = Session.getEffectiveUser().getEmail();
  return i.aud === GOOGLE_CLIENT && String(i.email_verified) === 'true' && !!me && String(i.email).toLowerCase() === me.toLowerCase();
}

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents); if (q.action === 'code') return out(finish(q)); if (!isOwner(q.token)) return out({ error: 'owner' });
    if (q.action === 'connect') {
      if (!P.getProperty('WITHINGS_CLIENT_ID') || !P.getProperty('WITHINGS_CLIENT_SECRET')) return out({ error: 'setup' });
      var state = Utilities.getUuid(); CacheService.getScriptCache().put('state', state, 600);
      return out({ url: 'https://account.withings.com/oauth2_user/authorize2?response_type=code&client_id=' + encodeURIComponent(P.getProperty('WITHINGS_CLIENT_ID')) + '&scope=user.metrics,user.activity&redirect_uri=' + encodeURIComponent(CALLBACK) + '&state=' + state, state: state });
    }
    if (q.action === 'disconnect') { P.deleteProperty('TOKENS'); return out({ ok: true }); }
    if (q.action === 'data') return out(data(Number(q.since) || 0, Number(q.sleepSince) || 0));
    return out({ error: 'action' });
  } catch (x) { return out({ error: /^(login|limit|withings)$/.test(x.message) ? x.message : 'server' }); }
}

function doGet() { return page('Мостът към Withings работи.'); }

/**
 * Разменя кода от Withings. Страницата за връщане няма вход с Google, затова тук пази state:
 * случаен, даден само на собственика при „Свържи“, за еднократна употреба и валиден 10 минути.
 */
function finish(q) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var c = CacheService.getScriptCache(), s = c.get('state'); if (!s || typeof q.state !== 'string' || q.state !== s || typeof q.code !== 'string' || !q.code) return { error: 'state' }; c.remove('state'); } finally { lock.releaseLock(); }
  grant({ grant_type: 'authorization_code', code: q.code, redirect_uri: CALLBACK }); return { ok: true };
}

function grant(o) {
  o.action = 'requesttoken'; o.client_id = P.getProperty('WITHINGS_CLIENT_ID'); o.client_secret = P.getProperty('WITHINGS_CLIENT_SECRET');
  var r = JSON.parse(UrlFetchApp.fetch(API + '/v2/oauth2', { method: 'post', payload: o, muteHttpExceptions: true }).getContentText()); if (r.status !== 0) throw new Error('login');
  var t = { a: r.body.access_token, r: r.body.refresh_token, until: Date.now() + (r.body.expires_in - 120) * 1000 }; P.setProperty('TOKENS', JSON.stringify(t)); return t;
}
function access() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var t = JSON.parse(P.getProperty('TOKENS') || 'null'); if (!t) throw new Error('login'); return Date.now() < t.until ? t.a : grant({ grant_type: 'refresh_token', refresh_token: t.r }).a; } finally { lock.releaseLock(); }
}
function pages(path, o, token) {
  var all = [], n = 0;
  do {
    var r = JSON.parse(UrlFetchApp.fetch(API + path, { method: 'post', payload: o, headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true }).getContentText());
    if (r.status === 601) throw new Error('limit'); if (r.status === 343 || r.status === 401) throw new Error('login'); if (r.status !== 0) throw new Error('withings');
    all.push(r.body); o.offset = r.body.offset;
  } while (r.body.more && ++n < 10);
  return all;
}
/** Сънят за всяка нощ: [дата, минути сън, дълбок, лек, REM, оценка]. Обхватът user.activity го включва. */
function nights(since, now, token, day) {
  var best = {}, from = Math.max(since - 3 * 864e5, now - 366 * 864e5), min = function (s) { return Math.round((s || 0) / 60); };
  for (var a = from; a < now; a += 90 * 864e5) {
    pages('/v2/sleep', { action: 'getsummary', startdateymd: day(a), enddateymd: day(Math.min(a + 90 * 864e5, now)), data_fields: 'total_sleep_time,asleepduration,deepsleepduration,lightsleepduration,remsleepduration,sleep_score' }, token).forEach(function (b) {
      (b.series || []).forEach(function (s) {
        var d = s.data || {}, sum = (d.deepsleepduration || 0) + (d.lightsleepduration || 0) + (d.remsleepduration || 0), m = min(d.total_sleep_time || sum || d.asleepduration);
        // при дрямка или два уреда за един ден остава най-дългият запис
        if (m && (!best[s.date] || best[s.date][1] < m)) best[s.date] = [s.date, m, min(d.deepsleepduration), min(d.lightsleepduration), min(d.remsleepduration), d.sleep_score || 0];
      });
    });
  }
  return Object.keys(best).sort().map(function (k) { return best[k]; });
}
function data(since, sleepSince) {
  var token = access(), now = Date.now(), from = Math.max(since - 3 * 864e5, now - 366 * 864e5), kg = [], bp = [], cm = 0, cmAt = 0, steps = {}, day = function (t) { return Utilities.formatDate(new Date(t), Session.getScriptTimeZone(), 'yyyy-MM-dd'); };
  // височината се мери рядко, затова се търси отделно без начална дата
  pages('/measure', { action: 'getmeas', meastypes: '4', category: 1 }, token).forEach(function (b) { (b.measuregrps || []).forEach(function (g) { g.measures.forEach(function (m) { if (m.type === 4 && g.date > cmAt) { cmAt = g.date; cm = Math.round(m.value * Math.pow(10, m.unit) * 100); } }); }); });
  pages('/measure', { action: 'getmeas', meastypes: '1,9,10,11', category: 1, startdate: Math.floor(from / 1000), enddate: Math.floor(now / 1000) }, token).forEach(function (b) {
    (b.measuregrps || []).forEach(function (g) {
      var v = {}; g.measures.forEach(function (m) { v[m.type] = m.value * Math.pow(10, m.unit); });
      if (v[1]) kg.push([g.date * 1000, Math.round(v[1] * 10) / 10]); if (v[9] && v[10]) bp.push([g.date * 1000, Math.round(v[10]), Math.round(v[9]), Math.round(v[11] || 0)]);
    });
  });
  pages('/v2/measure', { action: 'getactivity', startdateymd: day(from), enddateymd: day(now), data_fields: 'steps' }, token).forEach(function (b) { (b.activities || []).forEach(function (a) { if (a.steps >= 0) steps[a.date] = a.steps; }); });
  // грешка само при съня не бива да скрива останалите данни
  var sleep = null; try { sleep = nights(sleepSince, now, token, day); } catch (x) { if (x.message === 'login') throw x; }
  return { sleep: sleep, kg: kg, bp: bp, steps: steps, cm: cm, cmAt: cmAt * 1000, at: now };
}
