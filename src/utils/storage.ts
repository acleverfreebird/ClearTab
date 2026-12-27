import { DEFAULT_STATE } from '../data/defaults';
import { StartpageState, WidgetConfig } from '../types/startpage';

const STORAGE_KEY = 'limedock_startpage_state_v1';

function mergeWidgets(incoming?: WidgetConfig[]): WidgetConfig[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return DEFAULT_STATE.widgets;
  }
  const knownIds = new Set(DEFAULT_STATE.widgets.map((w) => w.id));
  const seen = new Set<string>();
  const valid: WidgetConfig[] = [];

  for (const item of incoming) {
    if (item && knownIds.has(item.id) && !seen.has(item.id)) {
      const base = DEFAULT_STATE.widgets.find((w) => w.id === item.id)!;
      valid.push({
        ...base,
        enabled: Boolean(item.enabled),
      });
      seen.add(item.id);
    }
  }

  // Append any newly added default widgets not present in old backup
  for (const base of DEFAULT_STATE.widgets) {
    if (!seen.has(base.id)) {
      valid.push({ ...base });
    }
  }

  return valid;
}

export function hydrateState(raw: unknown): StartpageState {
  if (!raw || typeof raw !== 'object') return DEFAULT_STATE;
  const parsed = raw as Partial<StartpageState>;

  const groups =
    Array.isArray(parsed.bookmarkGroups) && parsed.bookmarkGroups.length > 0
      ? parsed.bookmarkGroups
      : DEFAULT_STATE.bookmarkGroups;

  const activeGroupId = groups.some((g) => g.id === parsed.activeGroupId)
    ? (parsed.activeGroupId as string)
    : groups[0].id;

  const incomingEngines =
    Array.isArray(parsed.engines) && parsed.engines.length > 0 ? parsed.engines : null;
  const isLegacyUnmodifiedEngines =
    incomingEngines &&
    incomingEngines.every((e) => !e.isCustom) &&
    !incomingEngines.some((e) => e.id === 'yandex' || e.id === 'duckduckgo');

  const engines =
    !incomingEngines || isLegacyUnmodifiedEngines
      ? DEFAULT_STATE.engines
      : incomingEngines;

  const activeEngineId = engines.some((e) => e.id === parsed.activeEngineId)
    ? (parsed.activeEngineId as string)
    : engines[1]?.id ?? engines[0].id;

  return {
    ...DEFAULT_STATE,
    ...parsed,
    version: 1,
    defaultViewMode: parsed.defaultViewMode === 'grid' ? 'grid' : 'focus',
    drawerTheme: parsed.drawerTheme === 'dark' ? 'dark' : 'light',
    gridColumns:
      parsed.gridColumns === 4 || parsed.gridColumns === 5 || parsed.gridColumns === 6
        ? parsed.gridColumns
        : DEFAULT_STATE.gridColumns,
    showFocusDock:
      typeof parsed.showFocusDock === 'boolean'
        ? parsed.showFocusDock
        : DEFAULT_STATE.showFocusDock,
    blurOnSearchFocus:
      typeof parsed.blurOnSearchFocus === 'boolean'
        ? parsed.blurOnSearchFocus
        : DEFAULT_STATE.blurOnSearchFocus,
    ambientEffect:
      parsed.ambientEffect === 'snow' ||
      parsed.ambientEffect === 'lantern' ||
      parsed.ambientEffect === 'sakura'
        ? parsed.ambientEffect
        : 'none',
    clock: {
      ...DEFAULT_STATE.clock,
      ...(parsed.clock ?? {}),
    },
    wallpaper: {
      ...DEFAULT_STATE.wallpaper,
      ...(parsed.wallpaper ?? {}),
      blur: Math.min(24, Math.max(0, Number(parsed.wallpaper?.blur ?? DEFAULT_STATE.wallpaper.blur))),
      dim: Math.min(75, Math.max(0, Number(parsed.wallpaper?.dim ?? DEFAULT_STATE.wallpaper.dim))),
    },
    engines,
    activeEngineId,
    bookmarkGroups: groups,
    activeGroupId,
    bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : DEFAULT_STATE.bookmarks,
    widgets: mergeWidgets(parsed.widgets),
    todos: Array.isArray(parsed.todos) ? parsed.todos : DEFAULT_STATE.todos,
    noteContent: typeof parsed.noteContent === 'string' ? parsed.noteContent : DEFAULT_STATE.noteContent,
    weatherCity: parsed.weatherCity?.name ? parsed.weatherCity : DEFAULT_STATE.weatherCity,
    customQuote: typeof parsed.customQuote === 'string' ? parsed.customQuote : '',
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
