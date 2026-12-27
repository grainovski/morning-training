// Скриптът server/withings.gs с имитация на услугите на Google и Withings
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../server/withings.gs', import.meta.url), 'utf8'),
  id = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url))).clientId;
const props = { WITHINGS_CLIENT_ID: 'cid', WITHINGS_CLIENT_SECRET: 'sec' },
  cache = {},
  calls = [];
let who = { aud: id, email: 'Me@x.bg', email_verified: 'true' },
  refresh = 0,
  sleepBad = false;
const R = (c, o) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o) }),
  T = 1798100000;
const ctx = vm.createContext({
  JSON,
  Date,
  Math,
  String,
  Number,
  Error,
  encodeURIComponent,
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props[k] ?? null,
      setProperty: (k, v) => {
        props[k] = v;
      },
      deleteProperty: (k) => {
        delete props[k];
      },
    }),
  },
  CacheService: {
    getScriptCache: () => ({
      get: (k) => cache[k] ?? null,
      put: (k, v) => {
        cache[k] = v;
      },
      remove: (k) => {
        delete cache[k];
      },
    }),
  },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'me@x.bg' }), getScriptTimeZone: () => 'x' },
  Utilities: { getUuid: () => 'st', formatDate: (d) => d.toISOString().slice(0, 10) },
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
  HtmlService: { createHtmlOutput: (t) => ({ setTitle: () => t }) },
  UrlFetchApp: {
    fetch(u, o) {
      calls.push([u, o?.payload]);
      if (u.includes('tokeninfo')) return who ? R(200, who) : R(400, {});
      if (u.endsWith('/v2/oauth2')) {
        if (o.payload.grant_type === 'refresh_token') refresh++;
        assert.equal(o.payload.client_secret, 'sec');
        return R(200, { status: 0, body: { access_token: 'at', refresh_token: 'rt' + refresh, expires_in: 10800 } });
      }
      if (o.payload.meastypes === '4')
        return R(200, {
          status: 0,
          body: { measuregrps: [{ date: T - 9e6, measures: [{ type: 4, value: 178, unit: -2 }] }] },
        });
      if (o.payload.action === 'getmeas')
        return R(200, {
          status: 0,
          body: o.payload.offset
            ? {
                measuregrps: [
                  {
                    date: T,
                    measures: [
                      { type: 10, value: 128, unit: 0 },
                      { type: 9, value: 79, unit: 0 },
                      { type: 11, value: 61, unit: 0 },
                    ],
                  },
                ],
              }
            : { more: 1, offset: 1, measuregrps: [{ date: T, measures: [{ type: 1, value: 82450, unit: -3 }] }] },
        });
      if (o.payload.action === 'getsummary') {
        if (sleepBad) return R(200, { status: 503 });
        return R(200, {
          status: 0,
          body: {
            more: false,
            offset: 0,
            series: [
              { date: '2026-12-23', data: { total_sleep_time: 3000 } },
              {
                date: '2026-12-23',
                data: {
                  total_sleep_time: 24120,
                  deepsleepduration: 4800,
                  lightsleepduration: 14400,
                  remsleepduration: 4920,
                  sleep_score: 78,
                },
              },
              { date: '2026-12-22', data: { asleepduration: 21600 } },
              { date: '2026-12-21', data: {} },
            ],
          },
        });
      }
      return R(200, { status: 0, body: { activities: [{ date: '2026-12-23', steps: 7123 }] } });
    },
  },
});
vm.runInContext(src, ctx);
const url = 'https://script.google.com/macros/s/abc/exec',
  post = (o) =>
    ctx.doPost({ postData: { contents: JSON.stringify({ token: 'ya29.abcdefghijklmnopqrstuv', url, ...o }) } }),
  plain = (o) => JSON.parse(JSON.stringify(o));
for (const w of [null, { ...who, aud: 'other' }, { ...who, email: 'x@x.bg' }]) {
  const o = who;
  who = w;
  assert.deepEqual(plain(post({ action: 'data' })), { error: 'owner' });
  who = o;
}
assert.equal(post({ action: 'data' }).error, 'login');
const c = post({ action: 'connect' });
assert(c.url.startsWith('https://account.withings.com/') && !c.url.includes('sec'));
assert(c.url.includes(encodeURIComponent('https://grainovski.github.io/morning-training/withings.html')));
assert.equal(c.state, 'st');
const code = (o) => plain(ctx.doPost({ postData: { contents: JSON.stringify({ action: 'code', ...o }) } }));
for (const o of [{}, { code: 'x' }, { code: 'x', state: 'bad' }, { state: 'st' }]) assert.equal(code(o).error, 'state');
assert(!props.TOKENS);
assert.deepEqual(code({ code: 'x', state: 'st' }), { ok: true });
assert.equal(
  calls.find((x) => x[1]?.code)[1].redirect_uri,
  'https://grainovski.github.io/morning-training/withings.html',
);
assert.equal(code({ code: 'x', state: 'st' }).error, 'state');
assert(ctx.doGet({ parameter: { code: 'x', state: 'st' } }).includes('работи'));
const d = plain(post({ action: 'data' }));
console.log(d);
assert.deepEqual(
  d.kg,
  [[T * 1000, 82.5]].map((x) => [x[0], Math.round(82.45 * 10) / 10]),
);
assert.deepEqual(d.bp, [[T * 1000, 128, 79, 61]]);
assert.equal(d.cm, 178);
assert.equal(d.steps['2026-12-23'], 7123);
assert.deepEqual(d.sleep, [
  ['2026-12-22', 360, 0, 0, 0, 0],
  ['2026-12-23', 402, 80, 240, 82, 78],
]);
sleepBad = true;
{
  const x = plain(post({ action: 'data' }));
  assert.equal(x.sleep, null);
  assert.equal(x.kg.length, 1);
}
sleepBad = false;
{
  const n = calls.length;
  post({ action: 'data', sleepSince: Date.now() });
  assert.equal(calls.slice(n).filter((x) => x[1]?.action === 'getsummary').length, 1);
}
props.TOKENS = JSON.stringify({ ...JSON.parse(props.TOKENS), until: 0 });
post({ action: 'data' });
assert.equal(refresh, 1);
assert(props.TOKENS.includes('rt1'));
// ключът за браузъра: само четене, без вход, до 180 дни
{
  let n = 0;
  const print = ctx.Utilities,
    owner = who;
  Object.assign(print, {
    getUuid: () => String(++n).padStart(8, '0') + '-aaaa-bbbb-cccc-ddddeeeeffff',
    DigestAlgorithm: { SHA_256: 1 },
    computeDigest: (a, s) => 'hash' + s,
    base64EncodeWebSafe: (s) => Buffer.from(s).toString('base64'),
  });
  who = null;
  assert.equal(post({ action: 'key' }).error, 'owner');
  who = owner;
  const { key } = post({ action: 'key' }),
    by = (o) => plain(ctx.doPost({ postData: { contents: JSON.stringify({ key, ...o }) } }));
  assert.match(key, /^\w{64}$/);
  assert(!props.KEYS.includes(key));
  who = null;
  assert.equal(by({ action: 'data' }).kg.length, 1);
  assert.equal(by({ action: 'myair' }).error, 'm-setup');
  for (const o of [
    { action: 'key' },
    { action: 'connect' },
    { action: 'disconnect' },
    { action: 'myairoff' },
    { action: 'myair', code: '123456' },
    { action: 'data', key: key.replace('1', '9') },
    { action: 'data', key: '' },
    { action: 'data', key: [key] },
  ])
    assert.equal(by(o).error, 'owner', JSON.stringify(o));
  const saved = props.KEYS;
  props.KEYS = JSON.stringify(JSON.parse(saved).map((x) => ({ ...x, until: Date.now() - 1 })));
  assert.equal(by({ action: 'data' }).error, 'owner');
  props.KEYS = saved;
  who = owner;
  for (let i = 0; i < 12; i++) post({ action: 'key' });
  assert.equal(JSON.parse(props.KEYS).length, 10);
}
post({ action: 'disconnect' });
assert(!props.TOKENS && !props.KEYS);
// myAir: имитация на входа с код по имейл и на данните
import crypto from 'node:crypto';
const M = { mfa: true, pass: 'pw', gql: 'ok', log: [] },
  H = (c, o, h = {}) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o), getAllHeaders: () => h }),
  b64 = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
let chal = '';
Object.assign(ctx.Utilities, {
  DigestAlgorithm: { SHA_256: 1 },
  computeDigest: (a, s) => crypto.createHash('sha256').update(s).digest(),
  base64EncodeWebSafe: b64,
  base64DecodeWebSafe: (s) => Buffer.from(s, 'base64url'),
  newBlob: (b) => ({ getDataAsString: () => b.toString('utf8') }),
  getUuid: () => crypto.randomUUID(),
});
const plainFetch = ctx.UrlFetchApp.fetch;
ctx.UrlFetchApp.fetch = (u, o) => {
  const host = new URL(u).host;
  if (!/resmed/.test(host)) return plainFetch(u, o);
  M.log.push([u, o]);
  if (host !== 'id.resmed.eu') assert(!JSON.stringify(o).includes('pw'));
  if (host === 'graphql.hyperdrive.resmed.eu') {
    assert.equal(o.headers.rmdcountry, 'BG');
    if (M.gql === 'stale') {
      M.gql = 'ok';
      return H(200, { errors: [{ errorInfo: { errorType: 'unauthorized', errorCode: 'x' } }] });
    }
    if (M.gql !== 'ok') return H(200, { errors: [{ errorInfo: { errorType: M.gql, errorCode: 'x' } }] });
    return H(200, {
      data: {
        getPatientWrapper: {
          sleepRecords: {
            items: [
              { startDate: '2026-12-22', totalUsage: 0 },
              { startDate: '2026-12-23', totalUsage: 412, ahi: 1.8, leakPercentile: 6, sleepScore: 92 },
              { startDate: '2026-12-21', totalUsage: 300, ahi: null },
            ],
          },
        },
      },
    });
  }
  assert.equal(o.followRedirects, false);
  if (u.endsWith('/authorize'))
    return H(400, {}, { 'Set-Cookie': ['sid="";Path=/;Max-Age=0', 'DT=dev; Path=/', 'x=1'] });
  assert(o.headers.Cookie.includes('DT=dev') && !o.headers.Cookie.includes('"'));
  if (u.endsWith('/authn')) {
    const q = JSON.parse(o.payload);
    return q.password !== M.pass
      ? H(401, { errorCode: 'E0000004' })
      : M.mfa
        ? H(200, {
            status: 'MFA_REQUIRED',
            stateToken: 'ST',
            _embedded: { factors: [{ id: 'fac1', _links: { verify: { href: 'https://evil.com/' } } }] },
          })
        : H(200, { status: 'SUCCESS', sessionToken: 'SS' });
  }
  if (u.includes('/factors/fac1/verify')) {
    const q = JSON.parse(o.payload);
    assert.equal(q.stateToken, 'ST');
    return q.passCode === ''
      ? H(200, { status: 'MFA_CHALLENGE' })
      : q.passCode === '123456'
        ? H(200, { status: 'SUCCESS', sessionToken: 'SS' })
        : H(403, { errorCode: 'E0000068' });
  }
  if (u.includes('/authorize?')) {
    const s = new URL(u).searchParams;
    assert.equal(s.get('sessionToken'), 'SS');
    chal = s.get('code_challenge');
    return H(302, {}, { Location: 'https://myair.resmed.eu#code=CC&state=1', 'Set-Cookie': 'sid=S1; Path=/' });
  }
  if (u.endsWith('/token')) {
    assert.equal(crypto.createHash('sha256').update(o.payload.code_verifier).digest('base64url'), chal);
    assert.equal(o.payload.code, 'CC');
    return H(200, {
      access_token: 'AT',
      id_token: 'h.' + Buffer.from(JSON.stringify({ myAirCountryId: 'BG', n: 'я' })).toString('base64url') + '.s',
      expires_in: 3600,
    });
  }
  throw Error(u);
};
const my = (code) => plain(post({ action: 'myair', code })),
  night = [
    ['2026-12-23', 412, 1.8, 6, 92],
    ['2026-12-21', 300, null, null, null],
  ];
{
  const w = who;
  who = { ...who, email: 'x@x.bg' };
  assert.equal(my().error, 'owner');
  assert.equal(M.log.length, 0);
  who = w;
}
assert.equal(my().error, 'm-setup');
props.MYAIR_EMAIL = 'a@b.bg';
props.MYAIR_PASSWORD = 'bad';
assert.equal(my().error, 'm-login');
props.MYAIR_PASSWORD = 'pw';
assert.equal(my('123456').error, 'm-late');
assert.equal(my().error, 'm-code');
assert.equal(my('0').error, 'm-badcode');
assert.equal(my('999999').error, 'm-badcode');
assert.deepEqual(my('123456').nights, night);
assert.equal(my('123456').error, 'm-late');
{
  const n = M.log.length;
  assert.deepEqual(my().nights, night);
  assert.equal(M.log.length, n + 1);
}
M.mfa = false;
M.gql = 'stale';
assert.deepEqual(my().nights, night);
for (const [k, e] of [
  ['badRequest', 'm-account'],
  ['serviceUnavailable', 'm-down'],
  ['zzz', 'm-changed'],
]) {
  M.gql = k;
  assert.equal(my().error, e);
}
M.gql = 'ok';
assert(!M.log.some((x) => x[0].includes('evil')));
assert.deepEqual(plain(post({ action: 'myairoff' })), { ok: true });
assert(!Object.keys(props).some((k) => k.startsWith('MYAIR')));
assert.equal(my().error, 'm-setup');
console.log('ok');
