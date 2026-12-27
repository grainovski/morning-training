/**
 * Мост между Withings, myAir и „Сутрешна тренировка“. Работи във вашия Google акаунт и отговаря само на вас.
 * Project Settings > Script properties: WITHINGS_CLIENT_ID, WITHINGS_CLIENT_SECRET. Ключът стои само там.
 * Deploy > New deployment > Web app: Execute as „Me“, Who has access „Anyone“.
 */
// Номерът на проекта в Google Cloud: приемат се уеб версията и приложението за Android от същия проект.
var GOOGLE_CLIENT = /^66214747876-\w+\.apps\.googleusercontent\.com$/, API = 'https://wbsapi.withings.net';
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
  return GOOGLE_CLIENT.test(i.aud) && String(i.email_verified) === 'true' && !!me && String(i.email).toLowerCase() === me.toLowerCase();
}

/**
 * Ключ за браузър, в който собственикът вече е влизал: с него данните се обновяват сами при отваряне, без прозорец на Google.
 * Важи 180 дни и само за четене на измерванията. Тук се пази само отпечатъкът му. „Прекъсни“ в приложението спира всички ключове.
 */
function print(k) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, k)); }
function keys() { return JSON.parse(P.getProperty('KEYS') || '[]').filter(function (x) { return x.until > Date.now(); }); }
function newKey() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), all = keys(); all.push({ h: print(k), until: Date.now() + 180 * 864e5 }); P.setProperty('KEYS', JSON.stringify(all.slice(-10))); return { key: k }; } finally { lock.releaseLock(); }
}
function hasKey(q) {
  if ((q.action !== 'data' && q.action !== 'myair') || q.code || typeof q.key !== 'string' || !/^\w{32,128}$/.test(q.key)) return false;
  var h = print(q.key); return keys().some(function (x) { return x.h === h; });
}

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents); if (q.action === 'code') return out(finish(q)); if (!hasKey(q) && !isOwner(q.token)) return out({ error: 'owner' });
    if (q.action === 'key') return out(newKey());
    if (q.action === 'connect') {
      if (!P.getProperty('WITHINGS_CLIENT_ID') || !P.getProperty('WITHINGS_CLIENT_SECRET')) return out({ error: 'setup' });
      var state = Utilities.getUuid(); CacheService.getScriptCache().put('state', state, 600);
      return out({ url: 'https://account.withings.com/oauth2_user/authorize2?response_type=code&client_id=' + encodeURIComponent(P.getProperty('WITHINGS_CLIENT_ID')) + '&scope=user.metrics,user.activity&redirect_uri=' + encodeURIComponent(CALLBACK) + '&state=' + state, state: state });
    }
    if (q.action === 'disconnect') { P.deleteProperty('TOKENS'); P.deleteProperty('KEYS'); return out({ ok: true }); }
    if (q.action === 'data') return out(data(Number(q.since) || 0, Number(q.sleepSince) || 0));
    if (q.action === 'myair') { var lock = LockService.getScriptLock(); lock.waitLock(20000); try { return out(myData(q.code)); } finally { lock.releaseLock(); } }
    if (q.action === 'myairoff') return out(myOff());
    return out({ error: 'action' });
  } catch (x) { return out({ error: /^(login|limit|withings|m-\w+)$/.test(x.message) ? x.message : 'server' }); }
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

// ───────── ResMed myAir (Европа) ─────────
// ResMed няма официален достъп за пациенти. Тези стъпки повтарят входа на myair.resmed.eu и могат да спрат всеки момент.
// Описани са в https://github.com/prestomation/resmed_myair_sensors (MIT). Адресите и номерата са на самия уеб сайт, не са тайни.
// По желание: Script properties MYAIR_EMAIL и MYAIR_PASSWORD. Паролата стои само там и се праща само на id.resmed.eu.
var OKTA = 'https://id.resmed.eu', OAUTH = OKTA + '/oauth2/aus2uznux2sYKTsEg417/v1/', MY_CLIENT = '0oa2uz04d2Pks2NgR417', MY_HOME = 'https://myair.resmed.eu', MY_FACTOR = 'emfg9cmjqxEPr52cT417', MY_KEY = 'da2-o66oo6xdnfh5hlfuw5yw5g2dtm';

function cookies() { return JSON.parse(P.getProperty('MYAIR_COOKIES') || '{}'); }
/** Заявка, която помни „бисквитките“ на входа: заради тях кодът по имейл не се иска всеки път. */
function okta(url, o) {
  var c = cookies(), h = o.headers || {}; h.Accept = 'application/json'; var line = Object.keys(c).map(function (k) { return k + '=' + c[k]; }).join('; '); if (line) h.Cookie = line;
  o.headers = h; o.muteHttpExceptions = true; o.followRedirects = false; var r = UrlFetchApp.fetch(url, o), all = r.getAllHeaders(), set = all['Set-Cookie'] || all['set-cookie'] || [];
  (Array.isArray(set) ? set : [set]).forEach(function (s) { var m = /^\s*(DT|sid)=([^;]+)/i.exec(s); if (m) { var k = m[1].toLowerCase() === 'dt' ? 'DT' : 'sid'; if (m[2] === '""') delete c[k]; else c[k] = m[2]; } }); P.setProperty('MYAIR_COOKIES', JSON.stringify(c));
  if (r.getResponseCode() === 429) throw new Error('m-limit'); return r;
}
function read(r) { try { return JSON.parse(r.getContentText()) || {}; } catch (x) { throw new Error('m-changed'); } }
function json(o) { return { method: 'post', contentType: 'application/json', payload: JSON.stringify(o) }; }

/** Вход с имейл и парола. Ако myAir иска код, той се праща по имейл и приложението го пита. */
function myLogin() {
  var u = P.getProperty('MYAIR_EMAIL'), p = P.getProperty('MYAIR_PASSWORD'); if (!u || !p) throw new Error('m-setup');
  if (!cookies().DT) okta(OAUTH + 'authorize', { method: 'get' });   // отговорът е грешка, нужна е само „бисквитката“
  var r = okta(OKTA + '/api/v1/authn', json({ username: u.trim(), password: p })), a = read(r); if (r.getResponseCode() === 401) throw new Error('m-login');
  if (a.status === 'SUCCESS' && a.sessionToken) return myToken(a.sessionToken); if (a.status === 'LOCKED_OUT') throw new Error('m-locked'); if (a.status === 'PASSWORD_EXPIRED') throw new Error('m-account'); if (a.status !== 'MFA_REQUIRED' || !a.stateToken) throw new Error('m-changed');
  var f = ((a._embedded || {}).factors || [])[0] || {}, id = /^[\w-]+$/.test(f.id || '') ? f.id : MY_FACTOR, url = OKTA + '/api/v1/authn/factors/' + id + '/verify?rememberDevice=true', q = okta(url, json({ passCode: '', stateToken: a.stateToken }));
  if (q.getResponseCode() !== 200) throw new Error('m-changed'); CacheService.getScriptCache().put('myair', JSON.stringify({ url: url, state: a.stateToken }), 300); throw new Error('m-code');
}
function myCode(code) {
  var c = CacheService.getScriptCache(), s = JSON.parse(c.get('myair') || 'null'); if (!s) throw new Error('m-late'); if (!/^\d{4,8}$/.test(String(code))) throw new Error('m-badcode');
  var r = okta(s.url, json({ passCode: String(code), stateToken: s.state })), a = read(r); if (r.getResponseCode() === 401) throw new Error('m-late'); if (r.getResponseCode() === 403) throw new Error('m-badcode'); if (a.status !== 'SUCCESS' || !a.sessionToken) throw new Error('m-changed');
  c.remove('myair'); return myToken(a.sessionToken);
}
function myToken(session) {
  var web = function (b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }, v = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), form = function (o) { return Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); };
  var r = okta(OAUTH + 'authorize?' + form({ client_id: MY_CLIENT, code_challenge: web(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v)), code_challenge_method: 'S256', prompt: 'none', redirect_uri: MY_HOME, response_mode: 'fragment', response_type: 'code', sessionToken: session, scope: 'openid profile email', state: Utilities.getUuid() }), { method: 'get' });
  var h = r.getAllHeaders(), m = /[#&]code=([^&]+)/.exec(String(h.Location || h.location || '')); if (!m) throw new Error('m-changed');
  var t = read(okta(OAUTH + 'token', { method: 'post', payload: { client_id: MY_CLIENT, redirect_uri: MY_HOME, grant_type: 'authorization_code', code_verifier: v, code: decodeURIComponent(m[1]) } })); if (!t.access_token || !t.id_token) throw new Error('m-changed');
  var part = t.id_token.split('.')[1]; while (part.length % 4) part += '='; var who = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(part)).getDataAsString());
  var o = { a: t.access_token, country: who.myAirCountryId, until: Date.now() + ((t.expires_in || 600) - 60) * 1000 }; P.setProperty('MYAIR_TOKEN', JSON.stringify(o)); return o;
}
/** Нощите от последните 30 дни: [дата, минути, AHI, теч в л/мин, оценка]. */
function myData(code) {
  var t = code ? myCode(code) : JSON.parse(P.getProperty('MYAIR_TOKEN') || 'null'), fresh = !!code; if (!t || Date.now() > t.until) { t = myLogin(); fresh = true; }
  var now = Date.now(), ymd = function (d) { return Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'yyyy-MM-dd'); };
  var ask = function () {
    var o = json({ operationName: 'GetPatientSleepRecords', variables: {}, query: 'query GetPatientSleepRecords { getPatientWrapper { sleepRecords(startMonth: "' + ymd(now - 30 * 864e5) + '", endMonth: "' + ymd(now) + '") { items { startDate totalUsage sleepScore ahi leakPercentile } } } }' });
    o.muteHttpExceptions = true; o.headers = { 'x-api-key': MY_KEY, Authorization: 'Bearer ' + t.a, rmdhandsetid: '02c1c662-c289-41fd-a9ae-196ff15b5166', rmdlanguage: 'en', rmdhandsetmodel: 'Chrome', rmdhandsetosversion: '127.0.6533.119', rmdproduct: 'myAir EU', rmdappversion: '1.0.0', rmdhandsetplatform: 'Web', rmdcountry: t.country };
    return UrlFetchApp.fetch('https://graphql.hyperdrive.resmed.eu/graphql', o);
  };
  var kind = function (r) { if (r.getResponseCode() === 401) return 'unauthorized'; if (r.getResponseCode() === 429) throw new Error('m-limit'); var e = (read(r).errors || [])[0]; return e ? (e.errorInfo || {}).errorType || 'other' : ''; };
  var r = ask(), k = kind(r); if (k === 'unauthorized' && !fresh) { t = myLogin(); r = ask(); k = kind(r); }
  if (k === 'badRequest') throw new Error('m-account'); if (k === 'serviceUnavailable') throw new Error('m-down'); if (k) throw new Error('m-changed');
  var items = (((read(r).data || {}).getPatientWrapper || {}).sleepRecords || {}).items; if (!Array.isArray(items)) throw new Error('m-changed'); var num = function (x) { return x === null || x === undefined || x === '' || isNaN(x) ? null : Math.round(Number(x) * 10) / 10; };
  return { nights: items.filter(function (i) { return Number(i.totalUsage) > 0; }).map(function (i) { return [i.startDate, Math.round(Number(i.totalUsage)), num(i.ahi), num(i.leakPercentile), num(i.sleepScore)]; }), at: now };
}
function myOff() { ['MYAIR_TOKEN', 'MYAIR_COOKIES', 'MYAIR_PASSWORD', 'MYAIR_EMAIL'].forEach(function (k) { P.deleteProperty(k); }); CacheService.getScriptCache().remove('myair'); return { ok: true }; }
