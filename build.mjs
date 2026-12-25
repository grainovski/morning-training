// node build.mjs → dist/index.html: един файл, който работи без интернет.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const b64 = (f) => fs.readFileSync('assets/' + f).toString('base64'),
  mime = (f) => (f.endsWith('jpg') ? 'image/jpeg' : 'image/webp');
const r = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'chrome90',
  legalComments: 'none',
});
const tex = Object.fromEntries(
  ['skin.jpg', 'shirt.jpg', 'shorts.jpg', 'shoes.jpg', 'eyes.jpg', 'hair.webp', 'brow.webp', 'lash.webp'].map((f) => [
    f.split('.')[0],
    `data:${mime(f)};base64,${b64(f)}`,
  ]),
);
const data = JSON.stringify({ meta: JSON.parse(fs.readFileSync('assets/man.json')), bin: b64('man.bin'), tex });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// Втора защита: страницата изпълнява само своя код (по контролна сума) и този на Google и се свързва само с тези адреси.
const NET = [
  'https://www.googleapis.com',
  'https://oauth2.googleapis.com',
  'https://openidconnect.googleapis.com',
  'https://accounts.google.com',
  'https://script.google.com',
  'https://script.googleusercontent.com',
  'https://grainovski.github.io',
];
const csp = (html) => {
  const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`,
  );
  const rules = [
    "default-src 'none'",
    `script-src ${own.join(' ')} https://accounts.google.com https://apis.google.com https://www.gstatic.com`,
    "style-src 'unsafe-inline' https://accounts.google.com",
    `connect-src 'self' data: blob: ${NET.join(' ')}`,
    "img-src 'self' data: blob:",
    'frame-src https://accounts.google.com',
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return html.replace('<!--CSP-->', () => `<meta http-equiv="Content-Security-Policy" content="${rules.join('; ')}">`);
};
const page = (config, head) =>
  csp(
    fs
      .readFileSync('src/index.html', 'utf8')
      .replace('<!--HEAD-->', head)
      .replace('/*CONFIG*/{}', () => JSON.stringify(config))
      .replace('/*DATA*/null', () => data)
      .replace('/*APP*/', () => js),
  );
// Номерът и датата на версията за „За програмата“; номерът трябва да е същият и в APK.
const pkg = JSON.parse(fs.readFileSync('package.json')),
  version = pkg.version.replace(/\.0$/, ''),
  about = { version, released: pkg.released };
if (!fs.readFileSync('android/AndroidManifest.xml', 'utf8').includes(`android:versionName="${version}"`))
  throw new Error('Различни версии в package.json и AndroidManifest.xml');
fs.mkdirSync('dist', { recursive: true });
const out = page(about, '');
fs.writeFileSync('dist/index.html', out);
console.log((out.length / 1e6).toFixed(2), 'MB');
// docs: вариантът за уеб адрес с вход с Google. Номерът на клиента е в config.json: { "clientId": "….apps.googleusercontent.com" }; той не е тайна.
const cfg = fs.existsSync('config.json') ? JSON.parse(fs.readFileSync('config.json')) : {};
fs.mkdirSync('docs', { recursive: true });
const web = page(
  { ...about, clientId: cfg.clientId ?? '' },
  '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#d6e6ee">',
);
fs.writeFileSync('docs/index.html', web);
fs.copyFileSync('web/manifest.webmanifest', 'docs/manifest.webmanifest');
for (const f of ['privacy.html', 'withings.html']) fs.copyFileSync('web/' + f, 'docs/' + f);
fs.copyFileSync('android/res/mipmap-xxxhdpi/icon.png', 'docs/icon.png');
fs.writeFileSync(
  'docs/sw.js',
  fs.readFileSync('web/sw.js', 'utf8').replaceAll(
    'VERSION',
    createHash('sha256')
      .update(web + fs.readFileSync('web/privacy.html'))
      .digest('hex')
      .slice(0, 12),
  ),
);
