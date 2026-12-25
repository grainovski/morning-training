# Сутрешна тренировка: изходен код
© 2026 Георги Райновски. Направена с Claude Code.

- `src/` код на приложението: `exercises.js` (движенията), `info.js` (текстовете), `plan.js` (генераторът), `man.js` (фигурата), `scene.js` (стаята и уредите), `app.js` и `index.html` (екраните).
- Структура на тренировката: загрявка с едно движение от Чигун, два кръга силови упражнения, две движения от Тай Чи (прехвърляне на тежестта и крачка), разтягане. Плавните движения използват `flow()` в `poses.js`.
- `npm install && npm run build` създава `dist/index.html`: един файл, който работи без интернет.
- Същата команда създава и `docs/`: вариантът за уеб адрес (GitHub Pages) с вход с Google. Номерът на Google клиента се записва в `config.json` като `{ "clientId": "…" }`. Той не е тайна.
- `src/log.js` е дневникът, калориите и седмичната оценка, `src/cloud.js` е входът с Google и записът в скритата папка на приложението в Drive на всеки потребител.
- `src/music.js` съчинява и свири музиката на място (Web Audio, без записи и чужди мелодии): видът зависи от упражнението, а темпото от продължителността на едно повторение. `src/cheer.js` са насърчителните реплики и моментите им. Гласът е на устройството; без български глас остават надпис и звънче.
- `android/` е самостоятелното приложение за Android (от 1.9): `build.sh` слага `dist/index.html` в APK, а `MainActivity.java` дава мост `AndroidApp`. Входът с Google минава през профилите на телефона (`AccountManager.getAuthToken`), защото Google не го позволява във WebView. Нужен е Android OAuth клиент в същия проект в Google Cloud: пакет `bg.morningtraining` и SHA-1 на ключа. Withings се отваря в браузъра и `withings.html` връща кода с адрес `bgmorningtraining://withings`. Нова версия се инсталира ръчно; приложението сравнява своя `versionCode` с `docs/android/version.json` и показва бутон за изтегляне на `docs/android/morning-training.apk`.
- `tools/` са скриптовете, с които е създадена фигурата.

Фигурата е от MakeHuman (CC0), подготвена с данните на VRM Avatar Maker (код MIT, фигури CC0). 3D графика: three.js (MIT).

`server/withings.gs` е мостът към Withings и (неофициално) към европейския myAir: Google Apps Script в акаунта на потребителя. Инструкцията е в началото на файла.

## Проверки
- Логика: `for t in tests/*.mjs; do node $t || echo ГРЕШКА $t; done` (8 файла, всеки завършва с код 0).
- Екрани: `npm i --no-save playwright && npx playwright install chromium`, после `npm run build` и `node tests/browser/<име>.cjs`. `cloud` (вход, Drive, календар, Withings, myAir с имитация) и `e2e` завършват с „грешки []“, `fit` дава `"n":0` за всеки от 7 размера, `dash` и `repeat` правят снимки (папка: `OUT=…`), `app` проверява приложението за Android с имитация на моста (завършва с „грешки []“), `timer` сверява таймера с часовника, `sound` мери музиката и проверява репликите с глас и без глас.
- Движения: `npx esbuild src/test.js --bundle --minify --outfile=test.js`, после `node tools/shots.cjs кадри.jpg 2 300 400 sitStand:0 sitStand:0.5` (нужен е ffmpeg).

## APK
Ubuntu или WSL: `sudo apt install aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk-headless`. После `npm run build` и
`ANDROID_JAR=/usr/lib/android-sdk/platforms/android-23/android.jar KEYSTORE=път/mt.jks KEYPASS=… ./android/build.sh изход.apk`. Преди това се вдига `versionCode` в `android/AndroidManifest.xml`. Ключът не е в хранилището. `./android/publish.sh изход.apk` проверява подписа и слага готовия APK и `version.json` в `docs/android/`, после commit и push: така телефоните научават за новата версия.
