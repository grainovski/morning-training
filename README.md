# Сутрешна тренировка: изходен код

© 2026 Георги Райновски. Направена с Claude Code.

- `src/` код на приложението: `exercises.js` (движенията), `info.js` (текстовете), `plan.js` (генераторът), `man.js` (фигурата), `scene.js` (стаята и уредите), `index.html` (екраните).
- Екраните са в отделни файлове: `state.js` (общото състояние и паметта на устройството), `nav.js` (смяна на екраните), `home.js` (начален), `setup.js` (съставяне), `player.js` (изпълнение), `stage.js` (рисуване), `voice.js` (звук), `done.js` (край и повторение), `diary.js` (дневник), `week.js` (седмична програма), `remind.js` (напомняния на телефона), `health.js` (Withings и myAir), `auto.js` (тихото им обновяване при отваряне и връщане, паузите между заявките и ключът за скрипта в уеб версията), `sync.js` (вход и синхронизация), `copies.js` (резервно копие), `update.js` (нова версия). `app.js` свързва бутоните и пуска приложението.
- Структура на тренировката: загрявка с едно движение от Чигун, два кръга силови упражнения, две движения от Тай Чи (прехвърляне на тежестта и крачка), разтягане. Движенията от Чигун и Тай Чи са водени (`guide.js`): поредица от тактове по 4 секунди, във всеки се прави едно нещо, а думите, надписът и фигурата вървят по таймера на тренировката. Първия път се правят само краката, после се добавят ръцете.
- `npm install && npm run build` създава `dist/index.html`: един файл, който работи без интернет.
- Същата команда създава и `docs/`: вариантът за уеб адрес (GitHub Pages) с вход с Google. Номерът на Google клиента се записва в `config.json` като `{ "clientId": "…" }`. Той не е тайна.
- `src/log.js` е дневникът, калориите и седмичната оценка, `src/cloud.js` е входът с Google и записът в скритата папка на приложението в Drive на всеки потребител.
- `src/doc.js` описва файла в Drive. Непознати полета и записи се пазят и се връщат непроменени (от 1.12), затова ново поле или нов вид запис не иска нищо повече. Познато поле не се маха и не сменя смисъла си; ако все пак се наложи, `FORMAT` се увеличава и файлът получава `need` със същото число: по-старите приложения тогава само четат и молят за обновяване. Версиите до 1.11 още изтриват непознатото.
- `src/music.js` съчинява и свири музиката на място (Web Audio, без записи и чужди мелодии): видът зависи от упражнението, а темпото от продължителността на едно повторение. `src/cheer.js` са насърчителните реплики и моментите им. Гласът е на устройството; без български глас остават надпис и звънче.
- `android/` е самостоятелното приложение за Android (от 1.9): `build.sh` слага `dist/index.html` в APK, а `MainActivity.java` дава мост `AndroidApp`. Входът с Google минава през профилите на телефона (`AccountManager.getAuthToken`), защото Google не го позволява във WebView. Нужен е Android OAuth клиент в същия проект в Google Cloud: пакет `bg.morningtraining` и SHA-1 на ключа. Напомнянията (от 1.15) са в `Reminders.java`: страницата му дава програмата през `AndroidApp.remind`, а телефонът сам насрочва следващото, и след рестарт. Withings се отваря в браузъра и `withings.html` връща кода с адрес `bgmorningtraining://withings`. Нова версия се инсталира ръчно; приложението сравнява своя `versionCode` с `docs/android/version.json` и показва бутон за изтегляне на `docs/android/morning-training.apk`.
- `tools/` са скриптовете, с които е създадена фигурата.

Фигурата е от MakeHuman (CC0), подготвена с данните на VRM Avatar Maker (код MIT, фигури CC0). 3D графика: three.js (MIT).

`server/withings.gs` е мостът към Withings и (неофициално) към европейския myAir: Google Apps Script в акаунта на потребителя. Инструкцията е в началото на файла.

## Проверки

- Логика: `npm test`.
- Екрани: `npx playwright install chromium`, `npm run build`, после `npm run test:screens` или само избрани, например `node tests/run.mjs safe fit`. `CHROME=път` ползва инсталиран Chrome, `OUT=папка` пази снимките.
  - `app` приложението за Android с имитация на моста и напомнянията, `cloud` вход, Drive, Withings и myAir с имитация, `auto` тихото обновяване на Withings и myAir, `e2e` цялата тренировка, `fit` всички размери на екрана;
  - `safe` прекъсната тренировка, съобщения по време на тренировка, едновременна синхронизация, резервно копие, загубена 3D сцена, `web` обновяване на уеб версията, работа без интернет и защитата на страницата;
  - `guide` водените движения: гласът, надписът и фигурата в един и същи момент;
  - `dash` и `repeat` снимки, `timer` таймерът спрямо часовника, `sound` музиката и репликите.
- Същото върви в GitHub при всяка промяна (`.github/workflows/check.yml`), заедно с проверка, че `docs/` и APK са сглобени точно от този код. Затова след промяна в `src/` се пускат `npm run build`, `android/build.sh` и `android/publish.sh` преди commit.
- Подреждане на кода: `npx prettier@3 --write src tests build.mjs web/sw.js`.
- Движения: `npx esbuild src/test.js --bundle --minify --outfile=test.js`, после `node tools/shots.cjs кадри.jpg 2 300 400 sitStand:0 sitStand:0.5` (нужен е ffmpeg).

## APK

Ubuntu или WSL: `sudo apt install aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk-headless`. После `npm run build` и
`ANDROID_JAR=/usr/lib/android-sdk/platforms/android-23/android.jar KEYSTORE=път/mt.jks KEYPASS=… ./android/build.sh изход.apk`. Преди това се вдигат `versionCode` и `versionName` в `android/AndroidManifest.xml` и `version` и `released` в `package.json`. Ключът не е в хранилището. `./android/publish.sh изход.apk` проверява подписа и слага готовия APK и `version.json` в `docs/android/`, после commit и push: така телефоните научават за новата версия.
