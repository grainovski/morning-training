# Сутрешна тренировка: изходен код
- `src/` код на приложението: `exercises.js` (движенията), `info.js` (текстовете), `plan.js` (генераторът), `man.js` (фигурата), `scene.js` (стаята и уредите), `app.js` и `index.html` (екраните).
- Структура на тренировката: загрявка с едно движение от Чигун, два кръга силови упражнения, две движения от Тай Чи (прехвърляне на тежестта и крачка), разтягане. Плавните движения използват `flow()` в `poses.js`.
- `npm install && npm run build` създава `dist/index.html`: един файл, който работи без интернет.
- Същата команда създава и `docs/`: вариантът за уеб адрес (GitHub Pages) с вход с Google. Номерът на Google клиента се записва в `config.json` като `{ "clientId": "…" }`. Той не е тайна.
- `src/log.js` е дневникът, калориите и седмичната оценка, `src/cloud.js` е входът с Google и записът в скритата папка на приложението в Drive на всеки потребител.
- `src/music.js` съчинява и свири музиката на място (Web Audio, без записи и чужди мелодии): видът зависи от упражнението, а темпото от продължителността на едно повторение. `src/cheer.js` са насърчителните реплики и моментите им. Гласът е на устройството; без български глас остават надпис и звънче.
- `android/` е приложението за Android (от 1.8): малък APK, който отваря уеб версията на цял екран в Chrome (Trusted Web Activity), защото Google не позволява вход във вграден WebView. Само се обновява с уеб версията. При първото отваряне `assets/move.html` чете дневника от версиите до 1.7 и го предава след `#from=` в адреса; `catchOld()` и `addOld()` в `src/app.js` го приемат след входа. За цял екран без адресната лента е нужен `https://grainovski.github.io/.well-known/assetlinks.json` (отделно хранилище `grainovski.github.io`); без него всичко друго работи. `android/build.sh` го сглобява. За обновяване върху вече инсталирано приложение е нужен същият ключ за подпис.
- `tools/` са скриптовете, с които е създадена фигурата.

Фигурата е от MakeHuman (CC0), подготвена с данните на VRM Avatar Maker (код MIT, фигури CC0). 3D графика: three.js (MIT).

`server/withings.gs` е мостът към Withings и (неофициално) към европейския myAir: Google Apps Script в акаунта на потребителя. Инструкцията е в началото на файла.

## Проверки
- Логика: `for t in tests/*.mjs; do node $t || echo ГРЕШКА $t; done` (8 файла, всеки завършва с код 0).
- Екрани: `npm i --no-save playwright && npx playwright install chromium`, после `npm run build` и `node tests/browser/<име>.cjs`. `cloud` (вход, Drive, календар, Withings, myAir с имитация) и `e2e` завършват с „грешки []“, `fit` дава `"n":0` за всеки от 7 размера, `dash` и `repeat` правят снимки (папка: `OUT=…`), `move` проверява преноса от стария APK, `timer` сверява таймера с часовника, `sound` мери музиката и проверява репликите с глас и без глас.
- Движения: `npx esbuild src/test.js --bundle --minify --outfile=test.js`, после `node tools/shots.cjs кадри.jpg 2 300 400 sitStand:0 sitStand:0.5` (нужен е ffmpeg).

## APK
Ubuntu или WSL: `sudo apt install aidl aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk-headless`. После `ANDROID_JAR=/usr/lib/android-sdk/platforms/android-23/android.jar KEYSTORE=път/mt.jks KEYPASS=… ./android/build.sh изход.apk`. Преди това се вдига `versionCode` в `android/AndroidManifest.xml`. Ключът не е в хранилището.
