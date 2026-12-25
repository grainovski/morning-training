// Пуска проверките: без аргумент логиката, с browser екраните (след npm run build), с имена само избраните.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname,
  args = process.argv.slice(2),
  logic = readdirSync(dir).filter((f) => f.endsWith('.test.mjs')),
  screens = readdirSync(dir + 'browser')
    .filter((f) => f.endsWith('.cjs') && !['seed.cjs', 'chrome.cjs', 'phone.cjs'].includes(f))
    .map((f) => 'browser/' + f),
  list = !args.length
    ? logic
    : args[0] === 'browser'
      ? screens
      : [...logic, ...screens].filter((f) => args.some((a) => f.replace(/^browser\//, '').split('.')[0] === a)),
  failed = [];
if (!list.length) throw new Error('Няма такава проверка');
const run = (f) =>
  new Promise((done) => {
    const p = spawn(process.execPath, [dir + f]),
      t0 = Date.now(),
      stop = setTimeout(() => p.kill('SIGKILL'), 9 * 60000);
    let out = '';
    for (const s of [p.stdout, p.stderr]) s.on('data', (d) => (out += d));
    p.on('close', (code) => {
      clearTimeout(stop);
      const ok = code === 0 && !/грешки \[\s*[^\]\s]/.test(out);
      console.log(ok ? '✓' : '✗', f, `${((Date.now() - t0) / 1000).toFixed(1)} с`);
      if (!ok) {
        failed.push(f);
        console.log(out);
      }
      done();
    });
  });
// таймерът се сверява с часовника, затова екраните вървят един по един
for (const f of list) await run(f);
console.log(failed.length ? `Не минаха: ${failed.join(', ')}` : `Всички ${list.length} проверки минаха.`);
process.exitCode = failed.length ? 1 : 0;
