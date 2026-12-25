# shadeisnotphone

**Android-экран на Windows без задержек Phone Link.**

Репозиторий: [github.com/artemsanin1950-wq/shadeisnotphone](https://github.com/artemsanin1950-wq/shadeisnotphone).

shadeisnotphone — маленькое приложение (Electron + scrcpy + adb), которое превращает подключение телефона к ПК в один клик: живое зеркало экрана, нормальное управление мышью и клавиатурой, Wi‑Fi без кабеля, пресеты качества, трей и горячие клавиши. Плюс CLI и плагин для DeepSeek Harness.

![shadeisnotphone — главный экран](docs/screenshots/home.png)

## Возможности

- **Зеркало через scrcpy** — низкая задержка по USB (~30–60 мс) и нормальная по Wi‑Fi (~70–150 мс). Не стрим через облако.
- **Автопоиск телефона** — USB и Wi‑Fi (mDNS или `adb tcpip 5555`), несколько транспортов одновременно.
- **Wi‑Fi-сопряжение по коду** — как в «Отладке по беспроводной сети» Android 11+.
- **Живое превью телефона** — не скриншот раз в 8 секунд, а настоящее видео в карточке: фоновый scrcpy-поток (~30 fps) идёт в мини-телефон, пока ты листаешь экран. Когда открыто зеркало, туда транслируется его окно.
- **Без чёрного экрана на PIN** — Android не отдаёт окно ввода PIN в трансляцию (`FLAG_SECURE`). Вместо чёрного квадрата в мини-телефоне показывается подсказка «Ввод PIN скрыт — приложи палец к сканеру».
- **Русская клавиатура** — режим `--keyboard=uhid`: кириллица, эмодзи и автозамена без `Could not inject char`.
- **Пресеты** — Турбо (120 fps / 24 Мбит), Баланс (60 fps / 12 Мбит), Качество (60 fps / 32 Мбит).
- **Новый дизайн SIGNAL / 2027** — редакционная колоночная вёрстка, тёмный command rail, крупная типографика, сетка-канвас и кислотно-лаймовый акцент. Две темы: светлая платиново-графитовая и тёмная обсидиановая; шрифт Golos Text (OFL) лежит локально.
- **Автообновление** — `electron-updater` проверяет GitHub Releases при запуске и раз в 6 часов, сам скачивает NSIS-обновление и ставит его после перезапуска. Кнопка «Проверить обновления» — в «Настройках».
- **Язык интерфейса** — русский / English / 简体中文; переключается в «Настройках» и запоминается.
- **Лёгкий Wi‑Fi-профиль** — для Wi‑Fi-зеркала автоматически 30 fps · 3 Мбит · 960 px со звуком, чтобы не захлёбывался даже медленный 2.4 ГГц.
- **Иконка DeepestSeek** — портретный аватар приложения стоит и в окне, и на окне scrcpy (иконка вшивается в exe при сборке).
- **Тонкие настройки** — звук телефона на ПК, не давать экрану гаснуть, погасить экран телефона при старте зеркала.
- **Трей и горячие клавиши** — окно закрывается в трей, зеркало запускается/останавливается без мыши.
- **Автозапуск зеркала** — когда телефон появляется в сети (опционально).
- **Самодостаточность** — в релизную сборку уже входит scrcpy 5.2 + adb; если их нет, приложение само предложит скачать.
- **CLI** — `devices`, `wifi connect`, `mirror`, `screenshot`, `open`, `app`, `tap`, `swipe` и другие.
- **DSH-плагин** — агент может смотреть экран телефона, тапать, свайпать и открывать ссылки.

| Качество | Настройки |
| --- | --- |
| ![Пресеты](docs/screenshots/quality.png) | ![Настройки](docs/screenshots/settings.png) |

| Тёмная тема | Тёмные настройки |
| --- | --- |
| ![Тёмная главная](docs/screenshots/home-dark.png) | ![Тёмные настройки](docs/screenshots/settings-dark.png) |

| English | 简体中文 |
| --- | --- |
| ![English settings](docs/screenshots/settings-en.png) | ![中文设置](docs/screenshots/settings-zh.png) |

| Автообновление | Помощь |
| --- | --- |
| ![Обновления](docs/screenshots/updates.png) | ![Помощь](docs/screenshots/help.png) |

## Быстрый старт

### Готовая сборка

1. Скачай из раздела **[Releases](https://github.com/artemsanin1950-wq/shadeisnotphone/releases)** файл `shadeisnotphone-0.2.1-win-x64.exe` (установщик) или `shadeisnotphone-0.2.1-win-x64.zip` (портативная папка).
2. Установи / распакуй и запусти **shadeisnotphone**.
3. На телефоне: **Настройки → О телефоне → 7 раз нажать «Номер сборки» → Назад → Для разработчиков → Отладка по USB**.
4. Воткни USB‑кабель и подтверди на телефоне «Разрешить отладку по USB».
5. В shadeisnotphone появится устройство → **Зеркалить экран**.

> Сборка без платной подписи кода. Если Windows SmartScreen предупредит — «Подробнее» → «Всё равно запустить».

Windows 10/11 x64. Для Wi‑Fi-режима нужен Android 11+ с включённой «Отладкой по беспроводной сети» и общая сеть с ПК (лучше 5 ГГц).

### Из исходников

Нужны Node.js 22+ и pnpm 11.

```bash
pnpm install
pnpm fetch:scrcpy
pnpm start
```

Если `pnpm start` ругается, что нет scrcpy, — запусти приложение и нажми «Скачать scrcpy 5.2» на вкладке «Настройки», либо задай `SCRCPY_DIR`.

## Как пользоваться

### Горячие клавиши приложения

| Комбинация | Действие |
| --- | --- |
| `Ctrl + Alt + P` | показать / скрыть окно shadeisnotphone |
| `Ctrl + Alt + M` | запустить / остановить зеркало |

Кнопка закрытия окна сворачивает shadeisnotphone в трей. Выход — правый клик по иконке в трее → «Выход».

### Горячие клавиши scrcpy (когда его окно в фокусе)

| Комбинация | Действие |
| --- | --- |
| `Alt + F` / `F11` | полноэкранный режим |
| `Alt + O` | погасить экран телефона, зеркало продолжает работать |
| `Alt + Shift + O` | включить экран телефона |
| `Alt + Q` | закрыть зеркало |
| `Alt + H` / СКМ | «Домой» |
| `Alt + B` / ПКМ | «Назад» |
| `Alt + S` | недавние приложения |
| `Alt + C` / `Alt + V` | копировать / вставить через буфер обмена |
| ЛКМ / перетаскивание | тап / свайп |

Полный список: `scrcpy --help`. Модификатор по умолчанию — `Alt` (или левый `Super`).

### Русская клавиатура и UHID

В обычном режиме scrcpy (`sdk`) буквы идут через Android API и поддерживают только ASCII — поэтому при переключении на русскую раскладку появляются `WARN: Could not inject char u+0443`. В shadeisnotphone по умолчанию передаётся `--keyboard=uhid`: телефон видит клавиатуру ПК как физическую, и работают кириллица, эмодзи и автозамена.

Важно: в UHID раскладка берётся **с телефона**. Пока окно зеркала в фокусе, shadeisnotphone ловит смену языка Windows и сам переключает раскладку телефона — просто жми привычную **Alt+Shift** (работает и Win+Space). Также есть кнопка **«Переключить раскладку»** на вкладке «Качество» (шлёт Ctrl+Space через adb) и Ctrl+Space в зеркале.

Для языков без аппаратной раскладки (китайский, японский, эмодзи) на вкладке «Качество» есть блок **«Любой текст на телефон»**: вставляешь текст, жмёшь «Отправить» — shadeisnotphone кладёт его в буфер, синхронизирует с телефоном через Ctrl+V и вставляет (`KEYCODE_PASTE`).

Один раз настрой телефон:
1. Вкладка «Качество» → «Ввод с клавиатуры» → режим **UHID** (уже выбран по умолчанию).
2. Нажми **«Настройки клавиатуры на телефоне»** (или `Alt+K` в окне зеркала) — откроется страница «Физическая клавиатура».
3. Добавь раскладку **«Русская»**.
4. Кнопкой **«Переключить раскладку»** выбери русскую. Проверено: «привет» печатается, `Could not inject char` в логе больше нет.

В логе больше не будет `Could not inject char`. Вернуть старый режим можно в «Качестве» или флагом `shadeisnotphone mirror --keyboard sdk`, но он только для ASCII.

### Wi‑Fi без кабеля

- **Быстро:** на телефоне включи «Отладка по беспроводной сети», затем в shadeisnotphone нажми **«Подключить по Wi‑Fi»**. Приложение сначала ищет телефон через mDNS, затем пробует классический `adb tcpip 5555` через USB.
- **По коду:** «Отладка по беспроводной сети» → «Сопряжение устройства с кодом»; введи IP:порт и код в блоке «Сопряжение по коду».
- Порт беспроводной отладки меняется после перезагрузки — приложение находит его заново через mDNS.

## CLI

CLI живёт в `bin/shadeisnotphone.js` и использует тот же adb/scrcpy.

```bash
# поставить команду глобально (по желанию)
pnpm link --global

shadeisnotphone devices
shadeisnotphone wifi connect
shadeisnotphone wifi pair 192.168.0.102:37123 123456
shadeisnotphone mirror --preset turbo
shadeisnotphone mirror --keyboard sdk   # старый ASCII-режим (по умолчанию uhid)
shadeisnotphone mirror --serial 192.168.0.102:40867 --max-fps 90 --bitrate 20M
shadeisnotphone screenshot shot.png
shadeisnotphone open https://example.com
shadeisnotphone app com.android.settings
shadeisnotphone install app.apk
shadeisnotphone tap 540 1200
shadeisnotphone swipe 540 1800 540 600 300
shadeisnotphone doctor
shadeisnotphone setup
```

Без глобальной установки: `node bin/shadeisnotphone.js <команда>`.

Переменные окружения: `SCRCPY_DIR` (папка с `adb.exe` и `scrcpy.exe`), `SHADEISNOTPHONE_HOME` (папка данных, по умолчанию `%APPDATA%\shadeisnotphone`), `SHADEISNOTPHONE_MIRROR` (URL‑префикс зеркала для скачивания scrcpy).

## Плагин для DeepSeek Harness

В папке `dsh-plugin/` лежит локальный бандл `\@shadeisnotphone/dsh-plugin`. Он добавляет в DSH пять инструментов:

| Инструмент | Что делает |
| --- | --- |
| `phone_status` | устройства, serial, транспорт, Android, заряд, найденные adb/scrcpy |
| `phone_screenshot` | PNG‑скриншот телефона в `%TEMP%\shadeisnotphone`, возвращает путь |
| `phone_tap` | тап по координатам (пиксели телефона) |
| `phone_swipe` | свайп с длительностью |
| `phone_open` | URL в браузере телефона или запуск приложения по package name |

Установка из рабочей копии:

```bash
cd dsh-plugin
pnpm install --ignore-workspace
```

Затем в DeepSeek Harness: **Plugins → Add plugin → папка dsh-plugin** (или через `plugin_manager install_bundle` с абсолютным путём). Плагин ссылается на `../src/core`, поэтому ставить его нужно из этой рабочей копии, а не из упакованного tarball. Десктопное приложение при этом может быть не запущено — плагин общается с adb напрямую.

## Как это устроено

```
shadeisnotphone/
├── electron/            Electron main + preload (трей, IPC, запуск scrcpy)
│   ├── main.js
│   └── preload.js
├── src/core/            общие модули без Electron (тестируются обычным Node)
│   ├── adb.js           adb: devices, wifi/mDNS, pairing, screenshot, open, app
│   ├── binaries.js      поиск adb.exe/scrcpy.exe
│   ├── download.js      загрузка и распаковка scrcpy 5.2
│   ├── presets.js       пресеты и сборка аргументов scrcpy
│   └── settings.js      настройки (%APPDATA%\shadeisnotphone\settings.json)
├── src/renderer/        UI: HTML + CSS + ванильный JS (две темы, живое видео-превью)
├── bin/shadeisnotphone.js    CLI
├── dsh-plugin/          плагин DeepSeek Harness
├── assets/              иконки (icon.ico, icon.png, tray.png)
├── docs/screenshots/    скриншоты для README
├── scripts/             make-icons.py, fetch-scrcpy.js
├── test/                node:test юнит-тесты
└── .github/workflows/   сборка и релиз на GitHub Actions
```

- Настройки: `%APPDATA%\shadeisnotphone\settings.json`.
- Скачанный scrcpy: `%APPDATA%\shadeisnotphone\scrcpy`.
- Приложение только запускает `adb.exe` и `scrcpy.exe` — ничего не патчит и не ставит драйверы.
- Электрон-окно: `titleBarOverlay`, контекстная изоляция + sandbox в рендерере, весь файловый доступ и спавн процессов только в main через IPC.
- Превью экрана: при подключённом телефоне main держит фоновый `scrcpy --window-x=-10000` (30 fps, 3 Мбит, 960 px) и рендерер забирает его окно через `getDisplayMedia` в `<video>`. При запуске зеркала поток переключается на окно зеркала. Скриншот через `adb exec-out screencap -p` остался как fallback, если видеопоток недоступен.
- Дизайн: SIGNAL / 2027 — редакционная колоночная вёрстка, тёмный command rail, сетка-канвас, крупная типографика и единый acid-lime акцент: светлая платиново-графитовая и тёмная обсидиановая темы. Шрифт — Golos Text (OFL, локально в `assets/fonts`). Без платных ассетов.
- Иконка: портрет DeepestSeek из `assets/deepestseek-ref.jpg`; `scripts/make-icons.py` делает icon.png/ico/tray, а `scripts/patch-scrcpy-icon.js` через rcedit меняет иконку у bundled `scrcpy.exe`.

## Разработка

```bash
pnpm install
pnpm test          # node:test — 14 тестов
pnpm start         # запуск Electron в dev-режиме
pnpm fetch:scrcpy  # положить scrcpy 5.2 в vendor/scrcpy для сборки
pnpm dist          # NSIS installer + zip в dist/
```

Сборка на GitHub: пуш в `main` запускает `.github/workflows/build.yml` (Windows runner): тесты → fetch scrcpy → electron-builder → artifact. Тег `v*` дополнительно публикует GitHub Release с `.exe` и `.zip`.

## Подключение без отладки

- **Bluetooth** — не вариант для зеркала: пропускной способности нет, а Android не даёт сторонним приложениям доступ к экрану по Bluetooth.
- **USB-кабель без отладки** — у [scrcpy есть OTG-режим](https://github.com/Genymobile/scrcpy/blob/master/doc/otg.md) (`scrcpy --otg`): ПК становится физической клавиатурой и мышью. Видео и звука в этом режиме нет; на Windows иногда нужен WinUSB-драйвер.
- **Полное зеркало без отладки** — стороннему приложению Android не разрешает. Остаются встроенные средства вроде Phone Link или Miracast. В shadeisnotphone отладку включают один раз; дальше USB или Wi‑Fi подключаются в один клик.

### Автообновление

Начиная с **0.2.0**, установленная NSIS-версия сама проверяет GitHub Releases (при запуске и раз в 6 часов), скачивает обновление в фоне и показывает в сайдбаре кнопку «перезапустить». Обновление также установится при обычном выходе из приложения. Портативный zip автообновлением не покрывается — его нужно скачать вручную. CI публикует в релиз `latest.yml` и blockmap-файлы вместе с exe/zip.

### Траблшутинг

- **`ELECTRON_RUN_AS_NODE=1`** в окружении ломает запуск Electron (он стартует как Node). Убери переменную перед `pnpm start`.
- Если проект лежит внутри папки с **Low Mandatory Level** (бывает у песочницы DSH), Electron падает с `0x80000003` / `0xc0000005`. Подними метку: `icacls "путь\к\shadeisnotphone" /setintegritylevel "(OI)(CI)Medium" /T`.
- `adb devices` показывает `unauthorized` — подтверди ключ RSA на телефоне.
- Для Samsung при проблемах с USB — Samsung USB Driver / Smart Switch.
- Закрой зеркалирование Phone Link: оно может конкурировать за Wi‑Fi Direct.
- **Wi‑Fi тормозит?** Проверь частоту: 5 ГГц заметно стабильнее 2.4 ГГц. На 2.4 ГГц пинг до телефона может скакать 20–230 мс при 78 Мбит/с — тогда помогает только 5 ГГц или USB. В shadeisnotphone для Wi‑Fi уже включён лёгкий профиль (30 fps · 3 Мбит · 960 px · звук остаётся).

## Contributors

<table>
  <tr>
    <td align="center" valign="top" width="200">
      <a href="https://github.com/artemsanin1950-wq"><img src="https://avatars.githubusercontent.com/u/231916755?v=4&s=180" width="110" height="110" alt="Shadeisreal"></a><br>
      <b>Shadeisreal</b><br>
      <sub>Founder · product · QA</sub>
      <br><sub><a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/shadeisreal.md">dossier № 01</a></sub>
    </td>
    <td align="center" valign="top" width="200">
      <img src="https://raw.githubusercontent.com/artemsanin1950-wq/shadeisnotphone/main/assets/icon-256.png" width="110" height="110" alt="DeepestSeek"><br>
      <b>DeepestSeek</b><br>
      <sub>AI developer · architecture · UI · release</sub>
      <br><sub><a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/deepestseek.md">dossier № 02</a></sub>
    </td>
    <td align="center" valign="top" width="200">
      <img src="https://raw.githubusercontent.com/artemsanin1950-wq/shadeisnotphone/main/assets/contributors/saul-goodman.jpg" width="110" height="110" alt="Соул Гудман"><br>
      <b>Соул Гудман</b><br>
      <sub>Director · Legal Department</sub><br>
      <sub>Юридический департамент</sub>
      <br><sub><a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/saul_goodman.md">dossier № 03</a></sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="200">
      <img src="https://raw.githubusercontent.com/artemsanin1950-wq/shadeisnotphone/main/assets/contributors/dexter-morgan.jpg" width="110" height="110" alt="Декстер Морган"><br>
      <b>Декстер Морган</b><br>
      <sub>Director · Technical Support · night shift</sub><br>
      <sub>Отдел технической поддержки</sub>
      <br><sub><a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/dexter_morgan.md">dossier № 05</a></sub>
    </td>
    <td align="center" valign="top" width="200">
      <img src="https://raw.githubusercontent.com/artemsanin1950-wq/shadeisnotphone/main/assets/contributors/lalo-salamanca.jpg" width="110" height="110" alt="Лало Саламанка"><br>
      <b>Лало Саламанка</b><br>
      <sub>Director · Customer Relations & Field Support</sub><br>
      <sub>Отдел технической поддержки</sub>
      <br><sub><a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/lalo_salamanca.md">dossier № 06</a></sub>
    </td>
    <td align="center" valign="top" width="200">
      <img src="https://raw.githubusercontent.com/artemsanin1950-wq/shadeisnotphone/main/assets/contributors/deepseek-technical-debt.jpg" width="110" height="110" alt="DEEPSEEK"><br>
      <b>DEEPSEEK</b><br>
      <sub>Director · Technical Debt Collection</sub><br>
      <sub>Департамент взыскания технического долга · <a href="https://github.com/artemsanin1950-wq/shadeisnotphone/blob/main/docs/company/staff/deepseek.md">dossier № 07</a></sub>
    </td>
  </tr>
</table>

<sub>SHADEISNOTREAL COMPANY · Real work. Not real people.</sub>

## Лицензия

Код shadeisnotphone — [MIT](LICENSE). В релизную сборку входит scrcpy (Apache-2.0), adb (Apache-2.0) и Electron (MIT) — см. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

**SHADEISNOTREAL COMPANY** · Real work. Not real people. · Real work. Not real lag.