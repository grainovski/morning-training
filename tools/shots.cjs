// Кадри от упражненията за проверка на движенията. Първо: npx esbuild src/test.js --bundle --minify --outfile=test.js
// node tools/shots.cjs out.jpg cols w h  id:frac[:az[:y:h]] ...
const { chromium } = require('playwright');
const fs = require('fs'),
  http = require('http'),
  path = require('path'),
  cp = require('child_process');
const [out, cols, w, h, ...jobs] = process.argv.slice(2);
const R = path.resolve(__dirname, '..');
const srv = http
  .createServer((q, r) => {
    const f = path.join(R, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    fs.readFile(f, (e, d) => {
      if (e) {
        r.writeHead(404);
        return r.end();
      }
      r.writeHead(200, {
        'content-type':
          {
            '.html': 'text/html',
            '.js': 'text/javascript',
            '.json': 'application/json',
            '.jpg': 'image/jpeg',
            '.webp': 'image/webp',
          }[path.extname(f)] || 'application/octet-stream',
      });
      r.end(d);
    });
  })
  .listen(0, '127.0.0.1', async () => {
    const b = await chromium.launch();
    const p = await b.newPage();
    p.on('pageerror', (e) => console.log('ERR', e.message));
    p.on('console', (m) => {
      if (m.type() == 'error') console.log(m.text().slice(0, 300));
    });
    await p.goto(`http://127.0.0.1:${srv.address().port}/test.html`);
    const ids = await p.evaluate(() => boot());
    const fs_ = [];
    let i = 0;
    for (const j of jobs) {
      const [id, f, az, y, hh] = j.split(':');
      const cam =
        az !== undefined ? { ...(az !== '' ? { az: +az } : {}), ...(y ? { y: +y, h: +hh, w: 0.1 } : {}) } : null;
      const d = await p.evaluate((a) => shot(...a), [id, +f, +w, +h, cam]);
      const n = `${require('os').tmpdir()}/shot_${process.pid}_${i++}.jpg`;
      fs.writeFileSync(n, Buffer.from(d.split(',')[1], 'base64'));
      fs_.push(n);
    }
    await b.close();
    srv.close();
    cp.execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      ...fs_.flatMap((f) => ['-i', f]),
      '-filter_complex',
      fs_.length > 1
        ? `xstack=inputs=${fs_.length}:fill=white:layout=${fs_.map((_, k) => `${(k % cols) * w}_${Math.floor(k / cols) * h}`).join('|')}`
        : 'null',
      '-q:v',
      '3',
      out,
    ]);
    fs_.forEach((f) => fs.unlinkSync(f));
  });
