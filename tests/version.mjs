// Номерът на версията е на три места; ако се разминат, телефоните няма да научат за новата версия.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'),
  name = JSON.parse(read('package.json')).version.replace(/\.0$/, ''),
  m = read('android/AndroidManifest.xml').match(/versionCode="(\d+)" android:versionName="([\d.]+)"/),
  published = JSON.parse(read('docs/android/version.json'));
assert.equal(m[2], name);
assert.deepEqual(published, { code: +m[1], name });
console.log('версия', name, 'добре');
