'use strict';
(function () {
  const LANGS = ['ru', 'en', 'zh'];
  let lang = 'ru';
  const DICT = {
  "поиск телефона…": [
    "Searching for phone…",
    "正在查找手机…"
  ],
  "Устройство": [
    "Device",
    "设备"
  ],
  "Качество": [
    "Quality",
    "画质"
  ],
  "Настройки": [
    "Settings",
    "设置"
  ],
  "Помощь": [
    "Help",
    "帮助"
  ],
  "Подключение телефона и зеркало экрана.": [
    "Phone connection and screen mirroring.",
    "手机连接与屏幕镜像。"
  ],
  "Обновить": [
    "Refresh",
    "刷新"
  ],
  "Нужен scrcpy": [
    "scrcpy is missing",
    "需要 scrcpy"
  ],
  "Приложение работает через scrcpy и adb. Скачай их одной кнопкой или укажи папку, где они уже лежат.": [
    "shadeisnotphone runs on scrcpy and adb. Download them with one click or point to the folder where they already are.",
    "shadeisnotphone 通过 scrcpy 和 adb 运行。一键下载，或指定它们所在的文件夹。"
  ],
  "Скачать scrcpy 5.2": [
    "Download scrcpy 5.2",
    "下载 scrcpy 5.2"
  ],
  "Указать папку…": [
    "Choose folder…",
    "选择文件夹…"
  ],
  "Телефон не подключён": [
    "Phone not connected",
    "手机未连接"
  ],
  "Включи отладку по USB и подключи кабель — телефон появится здесь сам.": [
    "Enable USB debugging and connect the cable — your phone will appear here automatically.",
    "开启 USB 调试并连接数据线，手机便会自动出现在这里。"
  ],
  "Для разработчиков": [
    "Developer options",
    "开发者选项"
  ],
  "Настройки → О телефоне → 7 раз нажать «Номер сборки».": [
    "Settings → About phone → tap Build number 7 times.",
    "设置 → 关于手机 → 连续点击「版本号」7 次。"
  ],
  "Отладка по USB": [
    "USB debugging",
    "USB 调试"
  ],
  "Настройки → Для разработчиков → включить «Отладка по USB».": [
    "Settings → Developer options → turn on USB debugging.",
    "设置 → 开发者选项 → 开启「USB 调试」。"
  ],
  "Разрешить доступ": [
    "Allow access",
    "允许访问"
  ],
  "Подключить кабель и подтвердить ключ отладки на телефоне.": [
    "Connect the cable and confirm the debugging key on the phone.",
    "连接数据线，并在手机上确认调试密钥。"
  ],
  "Подробнее о подключении": [
    "More about connecting",
    "了解连接详情"
  ],
  "Подключено": [
    "Connected",
    "已连接"
  ],
  "Зеркалить экран": [
    "Mirror screen",
    "投屏"
  ],
  "Остановить зеркало": [
    "Stop mirroring",
    "停止投屏"
  ],
  "Пресет:": [
    "Preset:",
    "预设："
  ],
  "Баланс": [
    "Balanced",
    "均衡"
  ],
  "Турбо": [
    "Turbo",
    "极速"
  ],
  "Минимальная задержка": [
    "Minimum latency",
    "最低延迟"
  ],
  "На каждый день": [
    "Everyday use",
    "日常使用"
  ],
  "Максимум деталей": [
    "Maximum detail",
    "最高细节"
  ],
  "60 fps · 12 Мбит/с": [
    "60 fps · 12 Mbps",
    "60 fps · 12 Mbps"
  ],
  "изменить": [
    "change",
    "更改"
  ],
  "Зеркало запущено · PID": [
    "Mirror running · PID",
    "投屏运行中 · PID"
  ],
  "Подключения": [
    "Connections",
    "连接"
  ],
  "выбери транспорт для зеркала": [
    "choose the transport for mirroring",
    "选择投屏连接方式"
  ],
  "Wi‑Fi без кабеля": [
    "Wi‑Fi without a cable",
    "无线 Wi‑Fi"
  ],
  "Включи «Отладку по беспроводной сети» на телефоне и нажми кнопку. Приложение сначала поищет телефон через mDNS, затем попробует adb tcpip через USB.": [
    "Enable Wireless debugging on the phone, then press the button. shadeisnotphone looks for the phone via mDNS first, then tries adb tcpip over USB.",
    "在手机上开启「无线调试」后点击按钮。应用会先通过 mDNS 查找手机，再尝试通过 USB 执行 adb tcpip。"
  ],
  "Wi‑Fi не подключён": [
    "Wi‑Fi not connected",
    "Wi‑Fi 未连接"
  ],
  "Подключить по Wi‑Fi": [
    "Connect over Wi‑Fi",
    "通过 Wi‑Fi 连接"
  ],
  "Отключить": [
    "Disconnect",
    "断开"
  ],
  "Сопряжение по коду": [
    "Pair with a code",
    "使用配对码"
  ],
  "На телефоне: Отладка по беспроводной сети → «Сопряжение устройства с кодом». Введи IP:порт и код.": [
    "On the phone: Wireless debugging → Pair device with pairing code. Enter the IP:port and code.",
    "在手机上：无线调试 →「使用配对码配对设备」，输入 IP:端口和配对码。"
  ],
  "Сопрячь": [
    "Pair",
    "配对"
  ],
  "Горячие клавиши": [
    "Hotkeys",
    "快捷键"
  ],
  "показать / скрыть окно": [
    "show / hide window",
    "显示/隐藏窗口"
  ],
  "зеркало вкл / выкл": [
    "mirror on / off",
    "投屏开/关"
  ],
  "погасить экран телефона": [
    "turn phone screen off",
    "关闭手机屏幕"
  ],
  "зеркало во весь экран": [
    "mirror fullscreen",
    "全屏投屏"
  ],
  "закрыть зеркало": [
    "close mirror",
    "关闭投屏"
  ],
  "Мышь: ЛКМ — тап, ПКМ — «Назад», СКМ — «Домой». Клавиши работают, когда окно scrcpy в фокусе.": [
    "Mouse: left click — tap, right click — Back, middle click — Home. Keys work when the scrcpy window is focused.",
    "鼠标：左键=点击，右键=返回，中键=主屏幕。快捷键在 scrcpy 窗口获得焦点时生效。"
  ],
  "Журнал scrcpy": [
    "scrcpy log",
    "scrcpy 日志"
  ],
  "Качество и задержка": [
    "Quality and latency",
    "画质与延迟"
  ],
  "Пресеты scrcpy. Выбранный применяется при следующем запуске зеркала.": [
    "scrcpy presets. The selected one is applied the next time mirroring starts.",
    "scrcpy 预设。所选预设将在下次启动投屏时生效。"
  ],
  "Звук телефона на ПК": [
    "Phone audio on PC",
    "手机声音输出到电脑"
  ],
  "Транслировать звук вместе с картинкой.": [
    "Stream sound together with video.",
    "随画面一起传输声音。"
  ],
  "Не давать экрану гаснуть": [
    "Keep the screen awake",
    "保持屏幕常亮"
  ],
  "Телефон не уйдёт в сон, пока идёт зеркало.": [
    "The phone stays awake while mirroring.",
    "投屏期间手机不会休眠。"
  ],
  "Погасить экран телефона": [
    "Turn phone screen off",
    "关闭手机屏幕"
  ],
  "Экран выключится сразу после старта зеркала.": [
    "The screen turns off right after mirroring starts.",
    "投屏开始后立即关闭手机屏幕。"
  ],
  "Лёгкий профиль для Wi‑Fi": [
    "Light profile for Wi‑Fi",
    "Wi‑Fi 轻量模式"
  ],
  "30 fps · 3 Мбит · 960 px · звук включён — чтобы зеркало не захлёбывалось на медленной сети.": [
    "30 fps · 3 Mbps · 960 px · sound on — so mirroring stays smooth on a slow network.",
    "30 fps · 3 Mbps · 960 px · 保留声音——让投屏在慢速网络下保持流畅。"
  ],
  "Ввод с клавиатуры": [
    "Keyboard input",
    "键盘输入"
  ],
  "UHID — телефон видит клавиатуру ПК как физическую. Раскладка берётся с телефона. Переключай кнопкой ниже, Ctrl+Space в зеркале или привычной Alt+Shift в Windows — при активном окне зеркала shadeisnotphone синхронизирует раскладку Windows и телефона (RU/EN).": [
    "UHID — the phone sees the PC keyboard as a physical one and uses its own layout. Switch with the button below, Ctrl+Space in the mirror window, or your usual Alt+Shift in Windows — while the mirror window is focused, shadeisnotphone syncs the Windows and phone layouts (RU/EN).",
    "UHID — 手机将电脑键盘识别为实体键盘并沿用手机上的布局。可用下方按钮、投屏窗口里的 Ctrl+Space 或 Windows 中常用的 Alt+Shift 切换——当投屏窗口获得焦点时，shadeisnotphone 会同步 Windows 与手机的布局（俄语/英语）。"
  ],
  "UHID — все символы, включая русский": [
    "UHID — all characters, including Cyrillic",
    "UHID — 支持所有字符，包括俄语"
  ],
  "SDK — только ASCII (старый режим)": [
    "SDK — ASCII only (legacy mode)",
    "SDK — 仅 ASCII（旧模式）"
  ],
  "Переключить раскладку": [
    "Switch layout",
    "切换键盘布局"
  ],
  "Настройки клавиатуры на телефоне": [
    "Keyboard settings on phone",
    "手机键盘设置"
  ],
  "Если раскладки «Русская» ещё нет: открой «Настройки клавиатуры», добавь её и выбери. Кнопка «Переключить раскладку» отправляет Ctrl+Space на телефон. В зеркале окно настроек открывается по": [
    "If the Russian layout is missing, open keyboard settings, add it and select it. “Switch layout” sends Ctrl+Space to the phone. In the mirror window, the settings page opens with",
    "如果没有俄语布局，请打开键盘设置，添加并选择它。「切换键盘布局」会向手机发送 Ctrl+Space。在投屏窗口中，可用以下快捷键打开键盘设置："
  ],
  "Любой текст на телефон": [
    "Any text to phone",
    "向手机发送任意文字"
  ],
  "Для китайского, японского, эмодзи и любых других языков. Запусти зеркало и открой поле ввода на телефоне, вставь текст сюда и нажми «Отправить» — shadeisnotphone положит его в буфер и вставит через Ctrl+V.": [
    "For Chinese, Japanese, emoji and any other language. Start mirroring, focus a text field on the phone, paste text here and press Send — shadeisnotphone copies it and pastes with Ctrl+V.",
    "适用于中文、日文、表情符号及其他语言。启动投屏并在手机上聚焦输入框，把文字粘贴到这里后点击「发送」——shadeisnotphone 会将其复制到剪贴板并通过 Ctrl+V 粘贴。"
  ],
  "Отправить на телефон": [
    "Send to phone",
    "发送到手机"
  ],
  "Если зеркало уже запущено — останови его и запусти снова, чтобы применить настройки. «Турбо» расходует больше батареи и трафика.": [
    "If mirroring is already running, stop and start it again to apply settings. Turbo uses more battery and data.",
    "如果投屏正在运行，请停止后重新启动以应用设置。「极速」更耗电量和流量。"
  ],
  "Компоненты, поведение и данные приложения.": [
    "Components, behaviour and app data.",
    "组件、行为和应用程序数据。"
  ],
  "Компоненты": [
    "Components",
    "组件"
  ],
  "Проверить снова": [
    "Check again",
    "重新检测"
  ],
  "Версия scrcpy:": [
    "scrcpy version:",
    "scrcpy 版本："
  ],
  "· приложение": [
    "· app",
    "· 应用"
  ],
  "Поведение": [
    "Behaviour",
    "行为"
  ],
  "Тема оформления": [
    "Appearance theme",
    "外观主题"
  ],
  "Язык интерфейса": [
    "Interface language",
    "界面语言"
  ],
  "Светлая": [
    "Light",
    "浅色"
  ],
  "Тёмная": [
    "Dark",
    "深色"
  ],
  "Автоматически запускать зеркало": [
    "Start mirroring automatically",
    "自动启动投屏"
  ],
  "Когда телефон появляется в сети, а зеркала ещё нет — запустить с текущим пресетом.": [
    "When the phone comes online and no mirror is running, start it with the current preset.",
    "当手机上线且尚未投屏时，使用当前预设自动开启。"
  ],
  "Окно: показать / скрыть": [
    "Window: show / hide",
    "窗口：显示/隐藏"
  ],
  "Зеркало: вкл / выкл": [
    "Mirror: on / off",
    "投屏：开/关"
  ],
  "Закрытие окна сворачивает shadeisnotphone в трей. Выход — через меню трея или кнопку ниже.": [
    "Closing the window minimizes shadeisnotphone to the tray. To quit, use the tray menu or the button below.",
    "关闭窗口会将 shadeisnotphone 最小化到托盘。退出请使用托盘菜单或下方按钮。"
  ],
  "О приложении": [
    "About",
    "关于"
  ],
  "— открытая обёртка вокруг scrcpy.": [
    "— an open wrapper around scrcpy.",
    "— 基于 scrcpy 的开源封装。"
  ],
  "Открыть папку данных": [
    "Open data folder",
    "打开数据文件夹"
  ],
  "Выйти из shadeisnotphone": [
    "Quit shadeisnotphone",
    "退出 shadeisnotphone"
  ],
  "· лицензия MIT": [
    "· MIT license",
    "· MIT 许可证"
  ],
  "Подключение телефона": [
    "Connecting a phone",
    "连接手机"
  ],
  "Один раз включаем отладку — дальше всё в один клик.": [
    "Enable debugging once — then everything is one click.",
    "只需开启一次调试，之后一切一键完成。"
  ],
  "Настройки →": [
    "Settings →",
    "设置 →"
  ],
  "О телефоне": [
    "About phone",
    "关于手机"
  ],
  "→ 7 раз нажать на": [
    "→ tap 7 times",
    "→ 点击 7 次："
  ],
  "«Номер сборки»": [
    "“Build number”",
    "「版本号」"
  ],
  "→ включить": [
    "→ turn on",
    "→ 开启"
  ],
  "«Отладка по USB»": [
    "“USB debugging”",
    "「USB 调试」"
  ],
  "Подключить кабель и подтвердить на телефоне": [
    "Connect the cable and confirm on the phone",
    "连接数据线并在手机上确认"
  ],
  "«Разрешить отладку по USB»": [
    "“Allow USB debugging”",
    "「允许 USB 调试」"
  ],
  "Запустить shadeisnotphone — телефон появится сам.": [
    "Start shadeisnotphone — the phone will appear automatically.",
    "启动 shadeisnotphone——手机将自动出现。"
  ],
  "Samsung: если Windows не видит телефон, поставь Samsung USB Driver для Windows или Smart Switch.": [
    "Samsung: if Windows does not see the phone, install Samsung USB Driver for Windows or Smart Switch.",
    "三星：如果 Windows 无法识别手机，请安装 Samsung USB Driver for Windows 或 Smart Switch。"
  ],
  "Телефон и ПК в одной сети Wi‑Fi (лучше 5 ГГц).": [
    "Phone and PC on the same Wi‑Fi network (5 GHz preferred).",
    "手机和电脑连接同一个 Wi‑Fi（优先 5 GHz）。"
  ],
  "Настройки → Для разработчиков →": [
    "Settings → Developer options →",
    "设置 → 开发者选项 →"
  ],
  "«Отладка по беспроводной сети»": [
    "“Wireless debugging”",
    "「无线调试」"
  ],
  "Нажать": [
    "Press",
    "点击"
  ],
  "«Подключить по Wi‑Fi»": [
    "“Connect over Wi‑Fi”",
    "「通过 Wi‑Fi 连接」"
  ],
  "на вкладке «Устройство».": [
    "on the Device tab.",
    "（在「设备」标签页）。"
  ],
  "Если сеть молчит — раскрыть «Сопряжение по коду» на телефоне и ввести": [
    "If the network stays silent, open “Pair with a code” on the phone and enter",
    "如果网络没有响应，请在手机上打开「使用配对码配对设备」，输入"
  ],
  "IP:порт": [
    "IP:port",
    "IP:端口"
  ],
  "и код в приложении.": [
    "and the code in the app.",
    "以及应用中的配对码。"
  ],
  "Android 11+. Если mDNS режется — используем adb tcpip 5555 через USB. 5 ГГц заметно быстрее 2.4 ГГц; для слабого Wi‑Fi есть лёгкий профиль (30 fps · 3 Мбит · 960 px).": [
    "Android 11+. If mDNS is blocked, use adb tcpip 5555 over USB. 5 GHz is much faster than 2.4 GHz; for weak Wi‑Fi there is a light profile (30 fps · 3 Mbps · 960 px).",
    "需要 Android 11+。若 mDNS 被屏蔽，可通过 USB 使用 adb tcpip 5555。5 GHz 明显快于 2.4 GHz；弱 Wi‑Fi 可使用轻量模式（30 fps · 3 Mbps · 960 px）。"
  ],
  "Русский ввод": [
    "Russian input",
    "俄语输入"
  ],
  "На вкладке «Качество» выбери режим клавиатуры": [
    "On the Quality tab select keyboard mode",
    "在「画质」标签页选择键盘模式"
  ],
  "(он уже по умолчанию).": [
    "(it is the default).",
    "（默认已选中）。"
  ],
  "Нажми «Настройки клавиатуры на телефоне» или": [
    "Press “Keyboard settings on phone” or",
    "点击「手机键盘设置」或按"
  ],
  "в окне зеркала.": [
    "in the mirror window.",
    "（在投屏窗口中）。"
  ],
  "Добавь раскладку": [
    "Add the layout",
    "添加布局"
  ],
  "«Русская»": [
    "“Russian”",
    "「俄语」"
  ],
  "и выбери её для физической клавиатуры.": [
    "and select it for the physical keyboard.",
    "并为实体键盘选择该布局。"
  ],
  "Перезапусти зеркало. Теперь кириллица и эмодзи печатаются без предупреждений.": [
    "Restart mirroring. Cyrillic and emoji now type without warnings.",
    "重新启动投屏。现在可以输入西里尔字母和表情符号，不再出现警告。"
  ],
  "Режим SDK умеет только ASCII — это ограничение Android, а не shadeisnotphone.": [
    "SDK mode only supports ASCII — this is an Android limitation, not shadeisnotphone.",
    "SDK 模式仅支持 ASCII——这是 Android 的限制，而非 shadeisnotphone 的问题。"
  ],
  "Китайский, японский, эмодзи: блок «Любой текст на телефон» на вкладке «Качество».": [
    "Chinese, Japanese, emoji: use the “Any text to phone” block on the Quality tab.",
    "中文、日文、表情符号：请使用「画质」标签页的「向手机发送任意文字」模块。"
  ],
  "Если задержка всё ещё есть": [
    "If latency is still high",
    "如果仍然有延迟"
  ],
  "USB‑кабель напрямую в матплату, не через USB‑хаб.": [
    "Plug the USB cable directly into the motherboard, not through a hub.",
    "将 USB 数据线直接插到主板，不要使用集线器。"
  ],
  "Вкладка «Качество» → пресет": [
    "Quality tab → preset",
    "「画质」标签页 → 预设"
  ],
  "«Турбо»": [
    "“Turbo”",
    "「极速」"
  ],
  "Закрыть зеркалирование в Phone Link — оно забирает Wi‑Fi Direct.": [
    "Close Phone Link mirroring — it occupies Wi‑Fi Direct.",
    "关闭 Phone Link 的屏幕镜像——它会占用 Wi‑Fi Direct。"
  ],
  "Для Wi‑Fi: 5 ГГц вместо 2.4 ГГц и телефон ближе к роутеру.": [
    "For Wi‑Fi: use 5 GHz instead of 2.4 GHz and keep the phone closer to the router.",
    "Wi‑Fi：用 5 GHz 替代 2.4 GHz，并让手机靠近路由器。"
  ],
  "Задержка USB — примерно 30–60 мс, Wi‑Fi — 70–150 мс.": [
    "Latency: USB around 30–60 ms, Wi‑Fi around 70–150 ms.",
    "延迟：USB 约 30–60 毫秒，Wi‑Fi 约 70–150 毫秒。"
  ],
  "CLI и DeepSeek Harness": [
    "CLI and DeepSeek Harness",
    "CLI 与 DeepSeek Harness"
  ],
  "Терминал:": [
    "Terminal:",
    "终端："
  ],
  "Плагин для DeepSeek Harness лежит в": [
    "The DeepSeek Harness plugin is in",
    "DeepSeek Harness 插件位于"
  ],
  ". Инструкция — в README на GitHub.": [
    ". See the README on GitHub for instructions.",
    "。说明见 GitHub 上的 README。"
  ],
  "Превью экрана": [
    "Screen preview",
    "屏幕预览"
  ],
  "Телефон в карточке устройства — живое видео: приложение держит фоновый scrcpy-поток и показывает его прямо в рамке. Когда открыто зеркало, в мини-телефон транслируется его окно.": [
    "The phone in the device card is live video: shadeisnotphone keeps a background scrcpy stream and shows it inside the frame. While the mirror window is open, its view is shown in the mini phone.",
    "设备卡片中的手机显示的是实时视频：shadeisnotphone 在后台保持 scrcpy 流并显示在取景框内。打开投屏窗口时，迷你手机中显示的是该窗口的画面。"
  ],
  "Если телефон недоступен или экран выключен — показывается заглушка или последний скриншот. Видео идёт без задержки и обновляется, пока ты листаешь телефон.": [
    "If the phone is unavailable or the screen is off, a placeholder or the last screenshot is shown. Video updates live as you scroll the phone.",
    "如果手机不可用或屏幕关闭，则显示占位图或上一张截图。滚动手机时视频会实时更新。"
  ],
  "Например: 你好，世界! Привет 😀": [
    "e.g. 你好，世界! Привет 😀",
    "例如：你好，世界! Привет 😀"
  ],
  "телефон": [
    "phone",
    "手机"
  ],
  "телефон не авторизован": [
    "phone not authorized",
    "手机未授权"
  ],
  "scrcpy не найден": [
    "scrcpy not found",
    "未找到 scrcpy"
  ],
  "не найден": [
    "not found",
    "未找到"
  ],
  "Телефон найден, но не авторизован — подтверди «Разрешить отладку по USB» на экране телефона.": [
    "Phone found but not authorized — confirm “Allow USB debugging” on the phone screen.",
    "已找到手机但未授权——请在手机屏幕上确认「允许 USB 调试」。"
  ],
  "Запуск…": [
    "Starting…",
    "启动中…"
  ],
  "Подключаюсь…": [
    "Connecting…",
    "正在连接…"
  ],
  "Сопрягаю…": [
    "Pairing…",
    "正在配对…"
  ],
  "Распаковка…": [
    "Extracting…",
    "解压中…"
  ],
  "Готовлю загрузку…": [
    "Preparing download…",
    "正在准备下载…"
  ],
  "Список устройств обновлён": [
    "Device list refreshed",
    "设备列表已刷新"
  ],
  "Пресет: ": [
    "Preset: ",
    "预设："
  ],
  " — применится при следующем запуске зеркала": [
    " — applied the next time mirroring starts",
    " — 将在下次启动投屏时生效"
  ],
  "Раскладка клавиатуры: ": [
    "Keyboard layout: ",
    "键盘布局："
  ],
  "русская": [
    "Russian",
    "俄语"
  ],
  "переключена": [
    "switched",
    "已切换"
  ],
  "Отправлено": [
    "Sent",
    "已发送"
  ],
  "Отправляю…": [
    "Sending…",
    "正在发送…"
  ],
  "Текст отправлен на телефон": [
    "Text sent to the phone",
    "文字已发送到手机"
  ],
  "Ошибка": [
    "Error",
    "错误"
  ],
  "Введи текст для отправки": [
    "Enter text to send",
    "请输入要发送的文字"
  ],
  "Сначала запусти зеркало и открой поле ввода на телефоне": [
    "Start mirroring and focus a text field on the phone first",
    "请先启动投屏并在手机上聚焦输入框"
  ],
  "Не удалось отправить текст": [
    "Could not send the text",
    "无法发送文字"
  ],
  "Скачивание: ": [
    "Downloading: ",
    "下载："
  ],
  "Скачать scrcpy": [
    "Download scrcpy",
    "下载 scrcpy"
  ],
  "Скачиваю… ": [
    "Downloading… ",
    "下载中… "
  ],
  "лёгкий профиль": [
    "light profile",
    "轻量模式"
  ],
  "Wi‑Fi подключён": [
    "Wi‑Fi connected",
    "Wi‑Fi 已连接"
  ],
  "Ввод PIN скрыт": [
    "PIN entry is hidden",
    "已隐藏 PIN 输入"
  ],
  "Приложи палец к сканеру на телефоне": [
    "Use the fingerprint scanner on your phone",
    "请在手机上使用指纹解锁"
  ],
  "Ввод PIN Android помечает как защищённое окно и не отдаёт в трансляцию. В этом случае вместо чёрного кадра в карточке показывается подсказка — разблокируй телефон сканером отпечатка.": [
    "Android marks PIN entry as a secure window and never sends it to screen capture. Instead of a black frame the card now shows a hint — unlock the phone with the fingerprint scanner.",
    "Android 会将 PIN 输入标记为安全窗口，不会将其输出到屏幕捕获中。此时卡片不再显示黑屏，而是显示提示——请在手机上使用指纹解锁。"
  ],
  "Обновления": [
    "Updates",
    "更新"
  ],
  "Текущая версия": [
    "Current version",
    "当前版本"
  ],
  "Статус": [
    "Status",
    "状态"
  ],
  "Проверить обновления": [
    "Check for updates",
    "检查更新"
  ],
  "Перезапустить и установить": [
    "Restart and install",
    "重启并安装"
  ],
  "Проверка GitHub Releases при запуске и раз в 6 часов. Новая версия скачивается сама, останется перезапустить приложение.": [
    "Checks GitHub Releases on launch and every 6 hours. New versions download automatically — you only need to restart the app.",
    "启动时及每 6 小时检查 GitHub Releases。新版本会自动下载——只需重启应用。"
  ],
  "Обновления доступны в установленной версии.": [
    "Updates are available in the installed build.",
    "仅安装版支持更新。"
  ],
  "Автопроверка GitHub Releases включена.": [
    "GitHub Releases auto-check is on.",
    "已开启 GitHub Releases 自动检查。"
  ],
  "Проверяю обновления…": [
    "Checking for updates…",
    "正在检查更新…"
  ],
  "У тебя последняя версия.": [
    "You are on the latest version.",
    "已是最新版本。"
  ],
  "Доступна версия": [
    "Version available",
    "可用版本"
  ],
  "скачиваю…": [
    "downloading…",
    "正在下载…"
  ],
  "Скачиваю": [
    "Downloading",
    "正在下载"
  ],
  "Версия": [
    "Version",
    "版本"
  ],
  "загружена. Перезапусти приложение, чтобы обновиться.": [
    "is downloaded. Restart the app to update.",
    "已下载。请重启应用以更新。"
  ],
  "Не удалось проверить обновления:": [
    "Could not check for updates:",
    "检查更新失败："
  ],
  "Обновление готово": [
    "Update ready",
    "更新已就绪"
  ],
  "перезапустить": [
    "restart",
    "重启"
  ],
  "Скачиваю обновление": [
    "Downloading update",
    "正在下载更新"
  ],
  "Доступно обновление": [
    "Update available",
    "有可用更新"
  ],
  "Проверка обновлений запущена": [
    "Update check started",
    "已开始检查更新"
  ],
  "Не удалось проверить обновления": [
    "Could not check for updates",
    "无法检查更新"
  ],
  "Не удалось установить обновление": [
    "Could not install the update",
    "无法安装更新"
  ],
  "Подключение без отладки": [
    "Connecting without debugging",
    "不使用调试的连接方式"
  ],
  "Bluetooth для зеркала не подходит: пропускной способности не хватает, а доступа к экрану Android по Bluetooth не даёт.": [
    "Bluetooth is no good for mirroring: there is not enough bandwidth, and Android does not expose screen capture over Bluetooth.",
    "Bluetooth 不适合投屏：带宽不够，而且 Android 不会通过蓝牙提供屏幕捕获权限。"
  ],
  "USB-кабель без отладки: у scrcpy есть OTG-режим scrcpy --otg — компьютер становится физической клавиатурой и мышью. Видео и звука в этом режиме нет; на Windows иногда нужен WinUSB-драйвер.": [
    "USB cable without debugging: scrcpy has an OTG mode, scrcpy --otg — the computer becomes a physical keyboard and mouse. There is no video or audio in this mode; on Windows a WinUSB driver is sometimes required.",
    "无需调试的 USB 数据线：scrcpy 具有 OTG 模式 scrcpy --otg——电脑会成为实体键盘和鼠标。此模式没有视频和声音；Windows 上有时需要 WinUSB 驱动。"
  ],
  "Полное зеркало без отладки стороннему приложению Android не разрешает. Остаются встроенные средства вроде Phone Link или Miracast. В shadeisnotphone включи отладку один раз — дальше USB или Wi-Fi подключаются в один клик.": [
    "Full mirroring without debugging is not allowed for third-party apps by Android. Only built-in tools such as Phone Link or Miracast remain. Enable debugging in shadeisnotphone once — after that USB or Wi-Fi connects in one click.",
    "不开启调试的完整投屏无法由第三方应用实现，这是 Android 的限制。可以使用 Phone Link 或 Miracast 等内置方式。在 shadeisnotphone 中开启一次调试——之后 USB 或 Wi-Fi 一键连接。"
  ]
};
  const norm = (s) => String(s == null ? '' : s).replace(/[\u00a0\u202f]/g, ' ').replace(/[\u2011\u2013\u2212]/g, '-').replace(/\s+/g, ' ').trim();
  const NORM_DICT = {};
  for (const key of Object.keys(DICT)) NORM_DICT[norm(key)] = DICT[key];
  function partial(text) {
    if (lang === 'ru') return text;
    if (lang === 'en') return text.replace(/заряд /g, 'battery ').replace(/по сети/g, 'over Wi-Fi').replace(/Мбит\/с/g, 'Mbps');
    return text.replace(/заряд /g, '电量 ').replace(/по сети/g, '无线网络').replace(/Мбит\/с/g, 'Mbps');
  }
  function t(text) {
    if (lang === 'ru' || text == null) return String(text == null ? '' : text);
    const raw = String(text);
    const hit = NORM_DICT[norm(raw)];
    if (hit) return raw.replace(raw.trim(), hit[lang === 'en' ? 0 : 1]);
    const out = partial(raw);
    return out !== raw ? out : raw;
  }
  function translateDom(root) {
    if (lang === 'ru') return;
    const base = root || document.body;
    if (!base) return;
    const walker = document.createTreeWalker(base, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const raw = node.nodeValue;
      if (!raw || !raw.trim()) continue;
      const nv = t(raw);
      if (nv !== raw) node.nodeValue = nv;
    }
    base.querySelectorAll('[placeholder]').forEach((el) => {
      const p = el.getAttribute('placeholder');
      const hit = NORM_DICT[norm(p)];
      if (hit) el.setAttribute('placeholder', hit[lang === 'en' ? 0 : 1]);
    });
  }
  function setLang(next) {
    lang = LANGS.includes(next) ? next : 'ru';
    document.documentElement.lang = lang;
  }
  function getLang() { return lang; }
  window.ShadephoneI18n = { t, translateDom, setLang, getLang };
})();