/**
 * Copy for /apps. Facts come from the app repositories' README files and
 * GitHub Releases. Do not add prices, download counts, or testimonials.
 *
 * Images in public/apps/ were copied so the page does not hotlink:
 * - mac-optimizer-icon.png
 *     yostyang/mac-optimizer  docs/icon.png
 * - mac-optimizer-dashboard-light.png
 *     yostyang/mac-optimizer  docs/dashboard-light-2x.png
 * - mac-optimizer-dashboard-dark.png
 *     yostyang/mac-optimizer  docs/dashboard-dark-2x.png
 * - file-butler-icon.png
 *     yostyang/file-butler  docs/icon.png
 * - pane-icon.svg
 *     yostyang/pane  docs/pane.svg
 * - pane-layout-light.png
 *     yostyang/pane  docs/screenshots/layout-reference-light.png
 * - pane-layout-dark.png
 *     yostyang/pane  docs/screenshots/layout-reference-dark.png
 *
 * 文件管家 has no product screenshot in docs/. Tests/golden/*.png are cropped
 * UI-test fixtures of a file list, so they are not used. The page shows the icon.
 *
 * Versions are the newest GitHub Release a person can download, not an
 * unreleased commit. mac-optimizer README on main says the source tree is
 * 2.32.1 (build 67); the newest release asset is Mac-Optimizer-2.32.0.dmg
 * (2026-12-11). 文件管家 0.7.2 (2026-12-11). 分寸 0.5.0 is a prerelease
 * (2026-12-13); the README links that zip, and there is no stable release.
 */

export type AppFeature = {
  title: string;
  text: string;
};

export type AppLink = {
  href: string;
  label: string;
};

export type AppShot = {
  light: string;
  dark: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

export type MacApp = {
  id: string;
  name: string;
  englishName?: string;
  blurb: string;
  summary: string;
  version: string;
  versionLabel: string;
  platform: string;
  features: AppFeature[];
  download: AppLink;
  links: AppLink[];
  note: string;
  icon: { src: string; alt: string };
  shot?: AppShot;
};

export const macApps: MacApp[] = [
  {
    id: "mac-optimizer",
    name: "Mac一键优化",
    blurb: "排查卡顿、查看状态、管理日常工具。",
    summary:
      "不用重启，也能排查卡顿、查看状态和管理日常工具。按 ⌥Space 可以唤起全局命令面板。纯 Swift 写成的菜单栏应用。",
    version: "2.32.0",
    versionLabel: "正式版 2.32.0",
    platform: "macOS 13 及以上 · Apple 芯片与 Intel",
    features: [
      {
        title: "一键体检",
        text: "分析内存压力、CPU、Spotlight、后台虚拟机和高占用应用，并给出处理入口。退出应用前需要你确认。",
      },
      {
        title: "菜单栏与实时监控",
        text: "查看 CPU、GPU、温度、内存、磁盘、网速、风扇、电池和外设电量。面板里可以截图、开关麦克风、常亮、擦屏、充电上限和接显示器。",
      },
      {
        title: "桌面分区",
        text: "每块屏幕可以保存布局。按住 Shift 把窗口拖进分区，也可以把窗口位置存成工作模式。同一个区可以叠放多扇窗口，从左缘的图标切换。需要辅助功能权限，不会启动或退出应用。",
      },
      {
        title: "电池与充电",
        text: "查看健康度、循环次数、功率和预计充满时间。可以设置充电上限，或临时充到 100%。充电控制需要授权后台助手。",
      },
      {
        title: "网络诊断",
        text: "查看接口、代理、DNS、延迟和按应用的流量。分流优化可以一键应用，也可以一键还原原来的 hosts 和 DNS。",
      },
      {
        title: "清理预览",
        text: "先扫描缓存、日志、安装包和大文件，勾选确认后移到废纸篓。清理记录里仍在废纸篓的项目可以恢复。",
      },
    ],
    download: {
      href: "https://github.com/yostyang/mac-optimizer/releases/download/v2.32.0/Mac-Optimizer-2.32.0.dmg",
      label: "下载 2.32.0 的 DMG",
    },
    links: [
      { href: "https://github.com/yostyang/mac-optimizer", label: "GitHub" },
      { href: "https://github.com/yostyang/mac-optimizer/releases/tag/v2.32.0", label: "发布说明" },
      { href: "https://yostyang.github.io/mac-optimizer/", label: "介绍页" },
    ],
    note: "基础监控不需要特权助手。安装包未经过苹果公证。首次打开若提示无法验证开发者，到系统设置 › 隐私与安全性，点击「仍要打开」。",
    icon: { src: "/apps/mac-optimizer-icon.png", alt: "Mac一键优化图标" },
    shot: {
      light: "/apps/mac-optimizer-dashboard-light.png",
      dark: "/apps/mac-optimizer-dashboard-dark.png",
      width: 1180,
      height: 780,
      alt: "Mac一键优化的实时监控页，显示 CPU、内存、磁盘、网络和高占用进程",
      caption: "实时监控页。浅色和深色各一张，随系统外观切换。",
    },
  },
  {
    id: "file-butler",
    name: "文件管家",
    englishName: "File Butler",
    blurb: "原生的双栏文件管理器。",
    summary:
      "一个原生的 macOS 双栏文件管理器，灵感来自 Path Finder。纯 Swift 写成，没有第三方依赖。删除一律进废纸篓，不会直接永久删除。",
    version: "0.7.2",
    versionLabel: "0.7.2",
    platform: "macOS 13 及以上 · Apple 芯片与 Intel",
    features: [
      {
        title: "双栏与多标签",
        text: "左右两栏各自导航，用 ⌥⌘U 切换单栏或双栏。每栏有自己的标签页和历史，会记住上次打开的路径和视图。",
      },
      {
        title: "四种显示",
        text: "图标、列表、分栏、画廊。⌘1 到 ⌘4 切换，可以按名称、种类、日期、大小或标签分组排序。",
      },
      {
        title: "访达式操作",
        text: "新建、重命名、拷贝、剪切、粘贴、制作副本、压缩、移到废纸篓，支持撤销和重做。拷贝时有进度窗口和同名冲突处理。",
      },
      {
        title: "搜索",
        text: "⌘F 搜索。文件名走 searchfs，也可以按内容做全文搜索，多条条件可以存进侧边栏的「已存搜索」。",
      },
      {
        title: "置顶与布局",
        text: "常用的深层文件夹可以固定在侧边栏顶部。单双栏、各栏标签页和显示方式可以存成命名布局，在侧边栏、菜单或 ⌘K 里打开。",
      },
      {
        title: "效率工具",
        text: "命令面板、批量重命名、跨目录的文件架、文件夹空间分析，以及右侧预览和空格快速查看。外部程序改了文件，当前文件夹会跟着刷新。",
      },
    ],
    download: {
      href: "https://github.com/yostyang/file-butler/releases/download/v0.7.2/File-Butler-0.7.2.dmg",
      label: "下载 0.7.2 的 DMG",
    },
    links: [
      { href: "https://github.com/yostyang/file-butler", label: "GitHub" },
      { href: "https://github.com/yostyang/file-butler/releases/tag/v0.7.2", label: "发布说明" },
      { href: "https://yostyang.github.io/file-butler/", label: "介绍页" },
    ],
    note: "0.7.2 增加了外接磁盘的识别和推出，列表与分栏可以显示视频、图片和 PDF 封面。应用目前为本地自签名，以 MIT 许可证开源。首次打开请在「应用程序」里右键 › 打开；建议授予完全磁盘访问权限。它不能接管桌面，也不能替换系统的打开和保存对话框。",
    icon: { src: "/apps/file-butler-icon.png", alt: "文件管家图标" },
  },
  {
    id: "pane",
    name: "分寸",
    englishName: "Pane",
    blurb: "选一个区域，放入当前窗口。",
    summary:
      "原生 macOS 分屏工具。选一个区域，放入当前窗口；拖动分隔线，调整桌面布局。从 Mac一键优化 2.19.4 的分屏能力提取并重新设计。",
    version: "0.5.0",
    versionLabel: "0.5.0 预览版",
    platform: "macOS 13 及以上 · Apple 芯片与 Intel",
    features: [
      {
        title: "分区布局",
        text: "选择显示器和布局，拖动分隔线、按方向键或输入数字调整比例，再保存。按住 Shift 加方向键按 1% 微调，拖动时按住 Option 也可以微调。",
      },
      {
        title: "快捷归位",
        text: "从菜单栏图标或按 ⌘⌥P 打开快捷面板。预览后按 Return 归位，或按 1–8 直接放到对应分区。Esc 关闭面板。",
      },
      {
        title: "Shift 拖动",
        text: "开启「⇧ 拖动分屏」后，按住 Shift 拖动其他应用的窗口标题栏。指针进入高亮分区后先松鼠标，再松 Shift。窗口会按已保存的布局调整位置和大小。",
      },
      {
        title: "工作模式",
        text: "勾选要保存的窗口，输入名字。恢复前先看预览。原窗口找不到、屏幕断开或大小不合适时，会逐项跳过并说明原因。",
      },
      {
        title: "叠放切换",
        text: "在「分区」开启「叠放切换条」（默认关闭）。两扇或更多窗口放进同一分区后，把指针移到左缘，点击图标切换。相同应用的窗口有数字角标。",
      },
      {
        title: "从 Mac一键优化导入",
        text: "原来的用户可以在设置里导入布局、工作模式和应用分区。Shift 拖动请只在一个工具里开启。",
      },
    ],
    download: {
      href: "https://github.com/yostyang/pane/releases/download/v0.5.0/Pane-0.5.0.zip",
      label: "下载 0.5.0 的 ZIP",
    },
    links: [
      { href: "https://github.com/yostyang/pane", label: "GitHub" },
      { href: "https://github.com/yostyang/pane/releases/tag/v0.5.0", label: "发布说明" },
      { href: "https://yostyang.github.io/pane/", label: "介绍页" },
    ],
    note: "0.5.0 是预览版，使用临时签名，尚未公证。解压后打开「分寸.app」。第一次移动窗口前，在系统设置的辅助功能里允许「分寸」，再回到应用点「重新检查」。",
    icon: { src: "/apps/pane-icon.svg", alt: "分寸图标" },
    shot: {
      light: "/apps/pane-layout-light.png",
      dark: "/apps/pane-layout-dark.png",
      width: 1080,
      height: 760,
      alt: "分寸的分区页，可按屏幕调整布局，并单独保存或放弃草稿",
      caption: "分区页。浅色和深色各一张，随系统外观切换。",
    },
  },
];
