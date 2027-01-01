import { DEFAULT_STATE } from '../data/defaults';
import {
  BookmarkGroup,
  BookmarkIconMode,
  BookmarkItem,
  ClockFontFamily,
  ClockFontWeight,
  SearchEngine,
  StartpageState,
  TodoItem,
  WallpaperSourceType,
  WeatherCity,
  WidgetConfig,
} from '../types/startpage';

const STORAGE_KEY = 'limedock_startpage_state_v1';

const VALID_ICON_MODES = new Set<BookmarkIconMode>(['favicon', 'monogram', 'icon']);
const VALID_WALLPAPER_TYPES = new Set<WallpaperSourceType>(['preset', 'gradient', 'upload', 'url']);
const VALID_CLOCK_FONTS = new Set<ClockFontFamily>([
  'default',
  'minecraft',
  'rounded',
  'serif',
  'mono',
  'cyber',
  'poster',
]);
const VALID_CLOCK_WEIGHTS = new Set<ClockFontWeight>(['light', 'normal', 'medium', 'bold']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeGroups(incoming: unknown): BookmarkGroup[] {
  if (!Array.isArray(incoming)) return DEFAULT_STATE.bookmarkGroups;
  const valid: BookmarkGroup[] = [];
  const seen = new Set<string>();
  for (const item of incoming) {
    if (!isRecord(item)) continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    valid.push({ id, name });
  }
  return valid.length > 0 ? valid : DEFAULT_STATE.bookmarkGroups;
}

function sanitizeBookmarks(incoming: unknown, groups: BookmarkGroup[]): BookmarkItem[] {
  if (!Array.isArray(incoming)) return DEFAULT_STATE.bookmarks;
  const fallbackGroupId = groups[0].id;
  const groupIds = new Set(groups.map((g) => g.id));
  const valid: BookmarkItem[] = [];
  const seen = new Set<string>();

  for (const item of incoming) {
    if (!isRecord(item)) continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!id || !title || !url || seen.has(id)) continue;
    seen.add(id);

    const groupId =
      typeof item.groupId === 'string' && groupIds.has(item.groupId)
        ? item.groupId
        : fallbackGroupId;
    const iconMode: BookmarkIconMode = VALID_ICON_MODES.has(item.iconMode as BookmarkIconMode)
      ? (item.iconMode as BookmarkIconMode)
      : 'favicon';
    const color =
      typeof item.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(item.color)
        ? item.color
        : '#475569';

    valid.push({
      id,
      groupId,
      title,
      url,
      iconMode,
      iconKey: typeof item.iconKey === 'string' ? item.iconKey : undefined,
      color,
    });
  }

  return valid;
}

function sanitizeEngines(incoming: unknown): SearchEngine[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return DEFAULT_STATE.engines;
  }

  const valid: SearchEngine[] = [];
  const seen = new Set<string>();
  for (const item of incoming) {
    if (!isRecord(item)) continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const urlTemplate = typeof item.urlTemplate === 'string' ? item.urlTemplate.trim() : '';
    if (!id || !name || !urlTemplate || seen.has(id)) continue;
    seen.add(id);
    valid.push({
      id,
      name,
      urlTemplate,
      placeholder:
        typeof item.placeholder === 'string' && item.placeholder.trim()
          ? item.placeholder
          : `使用 ${name} 搜索`,
      shortLabel:
        typeof item.shortLabel === 'string' && item.shortLabel.trim()
          ? item.shortLabel
          : name.slice(0, 2).toUpperCase(),
      accent: typeof item.accent === 'string' ? item.accent : '#475569',
      isCustom: Boolean(item.isCustom),
    });
  }

  if (valid.length === 0) return DEFAULT_STATE.engines;

  const isLegacyUnmodifiedEngines =
    valid.every((e) => !e.isCustom) &&
    !valid.some((e) => e.id === 'yandex' || e.id === 'duckduckgo');

  return isLegacyUnmodifiedEngines ? DEFAULT_STATE.engines : valid;
}

function sanitizeTodos(incoming: unknown): TodoItem[] {
  if (!Array.isArray(incoming)) return DEFAULT_STATE.todos;
  const valid: TodoItem[] = [];
  const seen = new Set<string>();
  for (const item of incoming) {
    if (!isRecord(item)) continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!id || !text || seen.has(id)) continue;
    seen.add(id);
    valid.push({
      id,
      text,
      done: Boolean(item.done),
      createdAt:
        typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
          ? item.createdAt
          : Date.now(),
    });
  }
  return valid;
}

function sanitizeWeatherCity(incoming: unknown): WeatherCity {
  if (!isRecord(incoming)) return DEFAULT_STATE.weatherCity;
  const name = typeof incoming.name === 'string' ? incoming.name.trim() : '';
  const latitude = Number(incoming.latitude);
  const longitude = Number(incoming.longitude);
  if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return DEFAULT_STATE.weatherCity;
  }
  return {
    name,
    country: typeof incoming.country === 'string' ? incoming.country : '',
    admin1: typeof incoming.admin1 === 'string' ? incoming.admin1 : undefined,
    latitude,
    longitude,
  };
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeWidgetPosition(
  raw: unknown,
  fallback?: { x: number; y: number }
): { x: number; y: number } {
  if (isRecord(raw)) {
    const x = Number(raw.x);
    const y = Number(raw.y);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return {
        x: Math.round(Math.min(1600, Math.max(0, x))),
        y: Math.round(Math.min(2000, Math.max(0, y))),
      };
    }
  }
  return fallback ? { ...fallback } : { x: 0, y: 0 };
}

function mergeWidgets(incoming?: WidgetConfig[]): WidgetConfig[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return DEFAULT_STATE.widgets.map((w) => ({
      ...w,
      position: w.position ? { ...w.position } : { x: 0, y: 0 },
    }));
  }
  const knownMap = new Map(DEFAULT_STATE.widgets.map((w) => [w.id, w]));
  const seen = new Set<string>();
  const valid: WidgetConfig[] = [];

  for (const item of incoming) {
    if (isRecord(item) && typeof item.id === 'string' && !seen.has(item.id)) {
      const base = knownMap.get(item.id as WidgetConfig['id']);
      if (base) {
        valid.push({
          ...base,
          enabled: Boolean(item.enabled),
          colSpan: item.colSpan === 2 ? 2 : 1,
          position: sanitizeWidgetPosition(item.position, base.position),
        });
        seen.add(base.id);
      }
    }
  }

  // Append any newly added default widgets not present in old backup
  for (const base of DEFAULT_STATE.widgets) {
    if (!seen.has(base.id)) {
      valid.push({
        ...base,
        position: base.position ? { ...base.position } : { x: 0, y: 0 },
      });
    }
  }

  return valid;
}

function sanitizeDockBookmarkIds(
  incoming: unknown,
  bookmarks: BookmarkItem[],
  groups: BookmarkGroup[]
): string[] {
  const bookmarkIds = new Set(bookmarks.map((bm) => bm.id));
  if (Array.isArray(incoming)) {
    const valid: string[] = [];
    const seen = new Set<string>();
    for (const id of incoming) {
      if (typeof id === 'string' && bookmarkIds.has(id) && !seen.has(id)) {
        seen.add(id);
        valid.push(id);
      }
    }
    return valid.slice(0, 12);
  }
  // Backwards compatibility: hydrate from first 8 bookmarks in the primary group
  const firstGroupId = groups[0]?.id;
  return bookmarks
    .filter((bm) => bm.groupId === firstGroupId)
    .slice(0, 8)
    .map((bm) => bm.id);
}

export function hydrateState(raw: unknown): StartpageState {
  if (!isRecord(raw)) return DEFAULT_STATE;

  const groups = sanitizeGroups(raw.bookmarkGroups);
  const activeGroupId =
    typeof raw.activeGroupId === 'string' && groups.some((g) => g.id === raw.activeGroupId)
      ? raw.activeGroupId
      : groups[0].id;

  const bookmarks = sanitizeBookmarks(raw.bookmarks, groups);
  const dockBookmarkIds = sanitizeDockBookmarkIds(raw.dockBookmarkIds, bookmarks, groups);

  const engines = sanitizeEngines(raw.engines);
  const activeEngineId =
    typeof raw.activeEngineId === 'string' && engines.some((e) => e.id === raw.activeEngineId)
      ? raw.activeEngineId
      : engines[1]?.id ?? engines[0].id;

  const rawClock = isRecord(raw.clock) ? raw.clock : {};
  const rawWallpaper = isRecord(raw.wallpaper) ? raw.wallpaper : {};
  const wallpaperType: WallpaperSourceType = VALID_WALLPAPER_TYPES.has(
    rawWallpaper.type as WallpaperSourceType
  )
    ? (rawWallpaper.type as WallpaperSourceType)
    : DEFAULT_STATE.wallpaper.type;

  const rawBlur = Number(rawWallpaper.blur);
  const rawDim = Number(rawWallpaper.dim);

  return {
    version: 1,
    defaultViewMode: raw.defaultViewMode === 'grid' ? 'grid' : 'focus',
    drawerTheme: raw.drawerTheme === 'dark' ? 'dark' : 'light',
    gridColumns:
      raw.gridColumns === 4 || raw.gridColumns === 5 || raw.gridColumns === 6
        ? raw.gridColumns
        : DEFAULT_STATE.gridColumns,
    showFocusWeather: readBoolean(raw.showFocusWeather, DEFAULT_STATE.showFocusWeather),
    showFocusQuote: readBoolean(raw.showFocusQuote, DEFAULT_STATE.showFocusQuote),
    showFocusDock: readBoolean(raw.showFocusDock, DEFAULT_STATE.showFocusDock),
    dockBookmarkIds,
    dockShowShuffle: readBoolean(raw.dockShowShuffle, DEFAULT_STATE.dockShowShuffle),
    dockShowWallpaper: readBoolean(raw.dockShowWallpaper, DEFAULT_STATE.dockShowWallpaper),
    blurOnSearchFocus: readBoolean(raw.blurOnSearchFocus, DEFAULT_STATE.blurOnSearchFocus),
    enableSearchHistory: readBoolean(raw.enableSearchHistory, DEFAULT_STATE.enableSearchHistory),
    autoClearSearch: readBoolean(raw.autoClearSearch, DEFAULT_STATE.autoClearSearch),
    tabSwitchesEngine: readBoolean(raw.tabSwitchesEngine, DEFAULT_STATE.tabSwitchesEngine),
    searchHistory: Array.isArray(raw.searchHistory)
      ? raw.searchHistory
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .slice(0, 12)
      : DEFAULT_STATE.searchHistory,
    ambientEffect:
      raw.ambientEffect === 'snow' ||
      raw.ambientEffect === 'lantern' ||
      raw.ambientEffect === 'sakura'
        ? raw.ambientEffect
        : 'none',
    clock: {
      use24Hour: readBoolean(rawClock.use24Hour, DEFAULT_STATE.clock.use24Hour),
      showSeconds: readBoolean(rawClock.showSeconds, DEFAULT_STATE.clock.showSeconds),
      showDate: readBoolean(rawClock.showDate, DEFAULT_STATE.clock.showDate),
      fontFamily: VALID_CLOCK_FONTS.has(rawClock.fontFamily as ClockFontFamily)
        ? (rawClock.fontFamily as ClockFontFamily)
        : DEFAULT_STATE.clock.fontFamily,
      fontWeight: VALID_CLOCK_WEIGHTS.has(rawClock.fontWeight as ClockFontWeight)
        ? (rawClock.fontWeight as ClockFontWeight)
        : DEFAULT_STATE.clock.fontWeight,
    },
    wallpaper: {
      type: wallpaperType,
      value:
        typeof rawWallpaper.value === 'string' && rawWallpaper.value.trim()
          ? rawWallpaper.value
          : DEFAULT_STATE.wallpaper.value,
      blur: Number.isFinite(rawBlur)
        ? Math.min(24, Math.max(0, rawBlur))
        : DEFAULT_STATE.wallpaper.blur,
      dim: Number.isFinite(rawDim)
        ? Math.min(75, Math.max(0, rawDim))
        : DEFAULT_STATE.wallpaper.dim,
      vignette: readBoolean(rawWallpaper.vignette, DEFAULT_STATE.wallpaper.vignette),
    },
    engines,
    activeEngineId,
    bookmarkGroups: groups,
    activeGroupId,
    bookmarks,
    widgets: mergeWidgets(raw.widgets as WidgetConfig[] | undefined),
    widgetLayoutMode: raw.widgetLayoutMode === 'free' ? 'free' : 'grid',
    widgetDragEnabled: readBoolean(raw.widgetDragEnabled, DEFAULT_STATE.widgetDragEnabled),
    todos: sanitizeTodos(raw.todos),
    noteContent:
      typeof raw.noteContent === 'string' ? raw.noteContent : DEFAULT_STATE.noteContent,
    weatherCity: sanitizeWeatherCity(raw.weatherCity),
    customQuote: typeof raw.customQuote === 'string' ? raw.customQuote : '',
  };
}

export function loadStartpageState(): StartpageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    return hydrateState(JSON.parse(raw));
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveStartpageState(state: StartpageState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: '本地存储空间不足，建议压缩自定义壁纸或使用图片外链。',
    };
  }
}

export function exportStateAsJson(state: StartpageState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cleartab-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedJson(text: string): { state?: StartpageState; error?: string } {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'JSON 文件格式不正确，请检查文件内容。' };
    }
    const candidate = parsed as Record<string, unknown>;
    if (!candidate.wallpaper && !candidate.bookmarks && !candidate.widgets) {
      return { error: '未识别到有效的初晴起始页配置字段。' };
    }
    return { state: hydrateState(candidate) };
  } catch {
    return { error: 'JSON 解析失败，请确认导入的是未损坏的备份文件。' };
  }
}

export function compressWallpaperImage(file: File, maxWidth = 1920): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('请选择有效的图片文件（JPG、PNG、WebP）。'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片文件失败。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('无法解析该图片格式。'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('浏览器画布不可用，无法压缩图片。'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (dataUrl.length > 3_400_000) {
          // Second pass with stronger compression for localStorage safety
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
