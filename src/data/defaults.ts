import {
  BookmarkGroup,
  BookmarkItem,
  GradientPreset,
  QuoteItem,
  SearchEngine,
  StartpageState,
  TodoItem,
  WallpaperPreset,
  WeatherCity,
  WidgetConfig,
} from '../types/startpage';

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'forest-light',
    name: '林间晨光',
    subtitle: '静谧森系',
    src: './src/assets/images/wallpaper_forest_light_1798331967763.jpg',
    fallbackGradient: 'linear-gradient(135deg, #1b2a24 0%, #2b3f35 50%, #121c18 100%)',
  },
  {
    id: 'misty-peaks',
    name: '晨雾远山',
    subtitle: '淡雅留白',
    src: './src/assets/images/wallpaper_misty_peaks_1798331967433.jpg',
    fallbackGradient: 'linear-gradient(180deg, #cbd5e1 0%, #64748b 55%, #1e293b 100%)',
  },
  {
    id: 'night-ridge',
    name: '午夜雪峰',
    subtitle: '深邃暗夜',
    src: './src/assets/images/wallpaper_night_ridge_1798331968227.jpg',
    fallbackGradient: 'linear-gradient(180deg, #0b132b 0%, #1c2541 65%, #0f172a 100%)',
  },
  {
    id: 'quiet-coast',
    name: '静谧海岸',
    subtitle: '微光蓝调',
    src: './src/assets/images/wallpaper_quiet_coast_1798331968259.jpg',
    fallbackGradient: 'linear-gradient(180deg, #475569 0%, #94a3b8 50%, #334155 100%)',
  },
  {
    id: 'arch-shadow',
    name: '建筑光影',
    subtitle: '暖调几何',
    src: './src/assets/images/wallpaper_arch_shadow_1798331967855.jpg',
    fallbackGradient: 'linear-gradient(135deg, #78716c 0%, #44403c 60%, #1c1917 100%)',
  },
];

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'slate-dusk',
    name: '青灰暮色',
    css: 'linear-gradient(135deg, #0f172a 0%, #1e293b 52%, #334155 100%)',
  },
  {
    id: 'moss-mist',
    name: '苔藓微雾',
    css: 'linear-gradient(135deg, #13211b 0%, #243b30 55%, #374f43 100%)',
  },
  {
    id: 'nordic-fog',
    name: '北欧晴灰',
    css: 'linear-gradient(160deg, #334155 0%, #475569 50%, #64748b 100%)',
  },
  {
    id: 'midnight-ink',
    name: '玄墨纯暗',
    css: 'linear-gradient(180deg, #090d16 0%, #111827 100%)',
  },
  {
    id: 'warm-obsidian',
    name: '暖石深棕',
    css: 'linear-gradient(145deg, #1c1917 0%, #292524 55%, #44403c 100%)',
  },
  {
    id: 'deep-fjord',
    name: '深海峡湾',
    css: 'linear-gradient(140deg, #0c1f2e 0%, #163a52 55%, #1e4d6b 100%)',
  },
];

export const DEFAULT_ENGINES: SearchEngine[] = [
  {
    id: 'baidu',
    name: '百度',
    shortLabel: '百度',
    urlTemplate: 'https://www.baidu.com/s?wd={q}',
    placeholder: '搜索，或输入算式 / 网址直达',
    accent: '#2563eb',
  },
  {
    id: 'bing',
    name: '必应',
    shortLabel: 'Bing',
    urlTemplate: 'https://www.bing.com/search?q={q}',
    placeholder: '搜索，或输入算式 / 网址直达',
    accent: '#0ea5e9',
  },
  {
    id: 'google',
    name: '谷歌',
    shortLabel: 'G',
    urlTemplate: 'https://www.google.com/search?q={q}',
    placeholder: '使用谷歌搜索，或输入算式 / 网址直达',
    accent: '#4285f4',
  },
  {
    id: 'yandex',
    name: 'Yandex',
    shortLabel: 'Y',
    urlTemplate: 'https://yandex.com/search/?text={q}',
    placeholder: '使用 Yandex 搜索，或输入算式 / 网址直达',
    accent: '#dc2626',
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    shortLabel: 'DDG',
    urlTemplate: 'https://duckduckgo.com/?q={q}',
    placeholder: '使用 DuckDuckGo 隐私搜索',
    accent: '#ea580c',
  },
  {
    id: 'github',
    name: 'GitHub',
    shortLabel: 'GH',
    urlTemplate: 'https://github.com/search?q={q}',
    placeholder: '在 GitHub 中检索仓库与代码',
    accent: '#475569',
  },
  {
    id: 'zhihu',
    name: '知乎',
    shortLabel: '知乎',
    urlTemplate: 'https://www.zhihu.com/search?type=content&q={q}',
    placeholder: '在知乎中搜索问答与专栏',
    accent: '#0284c7',
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    shortLabel: 'B站',
    urlTemplate: 'https://search.bilibili.com/all?keyword={q}',
    placeholder: '在哔哩哔哩搜索视频与教程',
    accent: '#ec4899',
  },
];

export const DEFAULT_GROUPS: BookmarkGroup[] = [
  { id: 'frequent', name: '常用' },
  { id: 'work', name: '效率' },
  { id: 'dev', name: '开发' },
  { id: 'design', name: '设计' },
  { id: 'media', name: '影音' },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  // 常用
  { id: 'bm-1', groupId: 'frequent', title: 'GitHub', url: 'https://github.com', iconMode: 'favicon', color: '#1e293b' },
  { id: 'bm-2', groupId: 'frequent', title: '哔哩哔哩', url: 'https://www.bilibili.com', iconMode: 'favicon', color: '#ec4899' },
  { id: 'bm-3', groupId: 'frequent', title: '知乎', url: 'https://www.zhihu.com', iconMode: 'favicon', color: '#0284c7' },
  { id: 'bm-4', groupId: 'frequent', title: 'YouTube', url: 'https://www.youtube.com', iconMode: 'favicon', color: '#dc2626' },
  { id: 'bm-5', groupId: 'frequent', title: 'Notion', url: 'https://www.notion.so', iconMode: 'favicon', color: '#334155' },
  { id: 'bm-6', groupId: 'frequent', title: '微信读书', url: 'https://weread.qq.com', iconMode: 'favicon', color: '#0ea5e9' },
  { id: 'bm-7', groupId: 'frequent', title: '豆瓣', url: 'https://www.douban.com', iconMode: 'favicon', color: '#16a34a' },
  { id: 'bm-8', groupId: 'frequent', title: '少数派', url: 'https://sspai.com', iconMode: 'favicon', color: '#b91c1c' },
  { id: 'bm-9', groupId: 'frequent', title: 'Wikipedia', url: 'https://zh.wikipedia.org', iconMode: 'favicon', color: '#475569' },
  { id: 'bm-10', groupId: 'frequent', title: 'DeepL 翻译', url: 'https://www.deepl.com', iconMode: 'favicon', color: '#0f2b46' },

  // 效率
  { id: 'bm-11', groupId: 'work', title: '飞书文档', url: 'https://www.feishu.cn', iconMode: 'favicon', color: '#2563eb' },
  { id: 'bm-12', groupId: 'work', title: 'Linear', url: 'https://linear.app', iconMode: 'favicon', color: '#4f46e5' },
  { id: 'bm-13', groupId: 'work', title: '语雀', url: 'https://www.yuque.com', iconMode: 'favicon', color: '#16a34a' },
  { id: 'bm-14', groupId: 'work', title: 'Excalidraw', url: 'https://excalidraw.com', iconMode: 'favicon', color: '#6366f1' },
  { id: 'bm-15', groupId: 'work', title: 'Gmail', url: 'https://mail.google.com', iconMode: 'favicon', color: '#dc2626' },
  { id: 'bm-16', groupId: 'work', title: 'Google Drive', url: 'https://drive.google.com', iconMode: 'favicon', color: '#0284c7' },

  // 开发
  { id: 'bm-17', groupId: 'dev', title: 'MDN Docs', url: 'https://developer.mozilla.org', iconMode: 'favicon', color: '#1e293b' },
  { id: 'bm-18', groupId: 'dev', title: 'TypeScript', url: 'https://www.typescriptlang.org', iconMode: 'favicon', color: '#2563eb' },
  { id: 'bm-19', groupId: 'dev', title: 'Tailwind CSS', url: 'https://tailwindcss.com', iconMode: 'favicon', color: '#0ea5e9' },
  { id: 'bm-20', groupId: 'dev', title: 'Stack Overflow', url: 'https://stackoverflow.com', iconMode: 'favicon', color: '#ea580c' },
  { id: 'bm-21', groupId: 'dev', title: 'Vercel', url: 'https://vercel.com', iconMode: 'favicon', color: '#0f172a' },
  { id: 'bm-22', groupId: 'dev', title: 'Can I Use', url: 'https://caniuse.com', iconMode: 'favicon', color: '#b45309' },

  // 设计
  { id: 'bm-23', groupId: 'design', title: 'Figma', url: 'https://www.figma.com', iconMode: 'favicon', color: '#334155' },
  { id: 'bm-24', groupId: 'design', title: 'Dribbble', url: 'https://dribbble.com', iconMode: 'favicon', color: '#db2777' },
  { id: 'bm-25', groupId: 'design', title: 'Behance', url: 'https://www.behance.net', iconMode: 'favicon', color: '#1d4ed8' },
  { id: 'bm-26', groupId: 'design', title: 'Lucide Icons', url: 'https://lucide.dev', iconMode: 'favicon', color: '#ea580c' },
  { id: 'bm-27', groupId: 'design', title: 'Awwwards', url: 'https://www.awwwards.com', iconMode: 'favicon', color: '#18181b' },

  // 影音
  { id: 'bm-28', groupId: 'media', title: 'Spotify', url: 'https://open.spotify.com', iconMode: 'favicon', color: '#16a34a' },
  { id: 'bm-29', groupId: 'media', title: '网易云音乐', url: 'https://music.163.com', iconMode: 'favicon', color: '#dc2626' },
  { id: 'bm-30', groupId: 'media', title: '小宇宙播客', url: 'https://www.xiaoyuzhoufm.com', iconMode: 'favicon', color: '#0284c7' },
  { id: 'bm-31', groupId: 'media', title: 'Netflix', url: 'https://www.netflix.com', iconMode: 'favicon', color: '#b91c1c' },
];

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  {
    id: 'todo-notes',
    title: '待办与便签',
    description: '记录今日要事与随手灵感，实时自动保存',
    enabled: true,
    colSpan: 1,
    position: { x: 0, y: 0 },
  },
  {
    id: 'weather',
    title: '实时天气',
    description: '实时温度、湿度风速与未来三日气象简报',
    enabled: true,
    colSpan: 1,
    position: { x: 312, y: 0 },
  },
  {
    id: 'pomodoro',
    title: '专注番茄钟',
    description: '25 分钟专注与轻柔提示音，切回主页也能在顶部静默计时',
    enabled: true,
    colSpan: 1,
    position: { x: 624, y: 0 },
  },
  {
    id: 'calendar',
    title: '极简月历',
    description: '当月日程视图与今日高亮，一目了然',
    enabled: true,
    colSpan: 1,
    position: { x: 0, y: 312 },
  },
  {
    id: 'quote',
    title: '每日一言',
    description: '精选诗词与人文短句，支持刷新与自定义',
    enabled: true,
    colSpan: 1,
    position: { x: 312, y: 312 },
  },
];

export const DEFAULT_TODOS: TodoItem[] = [
  { id: 'td-1', text: '整理本周常用书签与工作流', done: false, createdAt: 1735200000000 },
  { id: 'td-2', text: '阅读 20 分钟精选技术专栏', done: false, createdAt: 1735200100000 },
  { id: 'td-3', text: '体验自定义壁纸与模糊遮罩调节', done: true, createdAt: 1735200200000 },
];

export const DEFAULT_CITY: WeatherCity = {
  name: '上海',
  country: '中国',
  admin1: '上海市',
  latitude: 31.2304,
  longitude: 121.4737,
};

export const PRESET_CITIES: WeatherCity[] = [
  DEFAULT_CITY,
  { name: '北京', country: '中国', admin1: '北京市', latitude: 39.9042, longitude: 116.4074 },
  { name: '杭州', country: '中国', admin1: '浙江省', latitude: 30.2741, longitude: 120.1551 },
  { name: '深圳', country: '中国', admin1: '广东省', latitude: 22.5431, longitude: 114.0579 },
  { name: '成都', country: '中国', admin1: '四川省', latitude: 30.5728, longitude: 104.0668 },
  { name: '东京', country: '日本', admin1: '东京都', latitude: 35.6762, longitude: 139.6503 },
  { name: '新加坡', country: '新加坡', latitude: 1.3521, longitude: 103.8198 },
  { name: '旧金山', country: '美国', admin1: '加利福尼亚州', latitude: 37.7749, longitude: -122.4194 },
];

export const CURATED_QUOTES: QuoteItem[] = [
  { text: '万物皆有裂痕，那是光照进来的地方。', author: '莱昂纳德·科恩' },
  { text: '行到水穷处，坐看云起时。', author: '王维' },
  { text: '少即是多，留白让注意力回到真正重要的事。', author: '密斯·凡·德罗' },
  { text: '慢慢来，比较快。', author: '生活札记' },
  { text: '凡是过往，皆为序章。', author: '莎士比亚' },
  { text: '清风徐来，水波不兴。', author: '苏轼' },
  { text: '保持饥饿，保持愚蠢，保持好奇。', author: '史蒂夫·乔布斯' },
  { text: '种一棵树最好的时间是十年前，其次是现在。', author: '丹比萨·莫约' },
  { text: '山高路远，看世界，也找自己。', author: '随笔集' },
  { text: '心有静气，方能致远。', author: '菜根谭' },
  { text: '把繁杂留给工具，把清澈留给思考。', author: '初晴格言' },
  { text: '云在青天水在瓶。', author: '李翱' },
];

export const BOOKMARK_COLORS: string[] = [
  '#65a30d',
  '#059669',
  '#0284c7',
  '#2563eb',
  '#6366f1',
  '#7c3aed',
  '#ec4899',
  '#ef5350',
  '#ea580c',
  '#f59e0b',
  '#334155',
];

export const DEFAULT_STATE: StartpageState = {
  version: 1,
  defaultViewMode: 'focus',
  drawerTheme: 'light',
  gridColumns: 5,
  showFocusWeather: true,
  showFocusQuote: true,
  showFocusDock: true,
  dockBookmarkIds: DEFAULT_BOOKMARKS.filter((bm) => bm.groupId === DEFAULT_GROUPS[0].id)
    .slice(0, 8)
    .map((bm) => bm.id),
  dockShowShuffle: true,
  dockShowWallpaper: true,
  blurOnSearchFocus: true,
  enableSearchHistory: true,
  autoClearSearch: true,
  tabSwitchesEngine: true,
  searchHistory: [],
  ambientEffect: 'none',
  clock: {
    use24Hour: true,
    showSeconds: false,
    showDate: false,
    fontFamily: 'default',
    fontWeight: 'light',
  },
  wallpaper: {
    type: 'preset',
    value: WALLPAPER_PRESETS[0].id,
    blur: 0,
    dim: 14,
    vignette: true,
  },
  engines: DEFAULT_ENGINES,
  activeEngineId: 'bing',
  bookmarkGroups: DEFAULT_GROUPS,
  activeGroupId: 'frequent',
  bookmarks: DEFAULT_BOOKMARKS,
  widgets: DEFAULT_WIDGETS,
  widgetLayoutMode: 'grid',
  widgetDragEnabled: true,
  todos: DEFAULT_TODOS,
  noteContent: '今日灵感：\n• 按 Tab 键可在纯净模式与网址网格间快速切换\n• 搜索栏支持算式（128*32）、单位换算（10km to mi）与色值预览（#6bc219）',
  weatherCity: DEFAULT_CITY,
  customQuote: '',
};
