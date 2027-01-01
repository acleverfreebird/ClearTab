import {
  Copy,
  Database,
  Image as ImageIcon,
  LayoutGrid,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  Timer,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BookmarkGrid } from './components/BookmarkGrid';
import { BookmarkModal } from './components/BookmarkModal';
import { ClockHero } from './components/ClockHero';
import { DesktopWidgets } from './components/DesktopWidgets';
import { DockEditorModal } from './components/DockEditorModal';
import { FocusDock } from './components/FocusDock';
import { OmniSearch } from './components/OmniSearch';
import { SettingsDrawer, SettingsTab } from './components/SettingsDrawer';
import { AmbientOverlay } from './components/AmbientOverlay';
import { WallpaperBackdrop } from './components/WallpaperBackdrop';
import { WeatherIcon } from './components/WeatherIcon';
import { CURATED_QUOTES, DEFAULT_STATE, DEFAULT_WIDGETS, WALLPAPER_PRESETS } from './data/defaults';
import { POMODORO_MODES, usePomodoro } from './hooks/usePomodoro';
import {
  BookmarkItem,
  StartpageState,
  ViewMode,
  WallpaperConfig,
  WeatherCity,
  WeatherSnapshot,
  WidgetPosition,
  WidgetType,
} from './types/startpage';
import { copyToClipboard } from './utils/browser';
import { EASE_FLUID, SPRING_SMOOTH, TRANSITION_FAST } from './utils/motion';
import { loadStartpageState, saveStartpageState } from './utils/storage';
import { describeWeatherCode, fetchLiveWeather } from './utils/weather';

export default function App() {
  const [state, setState] = useState<StartpageState>(() => loadStartpageState());
  const [viewMode, setViewMode] = useState<ViewMode>(() => state.defaultViewMode);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [gridSection, setGridSection] = useState<'bookmarks' | 'widgets'>('bookmarks');

  // Settings popover menu & centered modal
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  // Bookmark & Dock modals
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [bookmarkDefaultPinToDock, setBookmarkDefaultPinToDock] = useState(false);
  const [dockEditorOpen, setDockEditorOpen] = useState(false);

  // Weather live snapshot
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Active daily quote index
  const [quoteIndex, setQuoteIndex] = useState<number>(() => {
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return daySeed % CURATED_QUOTES.length;
  });

  // Non-intrusive bottom toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Refs for debounced persistence and race-free weather loading
  const hasMountedRef = useRef(false);
  const latestStateRef = useRef(state);
  const saveTimerRef = useRef<number | null>(null);
  const weatherReqIdRef = useRef(0);

  latestStateRef.current = state;

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const pomodoro = usePomodoro(notify);

  // Sync Tailwind v4 dark class on <html> for drawer & modals
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.drawerTheme === 'dark');
  }, [state.drawerTheme]);

  // Flush any pending debounced state save before page unload or unmount
  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current === null) return;
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    saveStartpageState(latestStateRef.current);
  }, []);

  useEffect(() => {
    window.addEventListener('beforeunload', flushPendingSave);
    window.addEventListener('pagehide', flushPendingSave);
    return () => {
      window.removeEventListener('beforeunload', flushPendingSave);
      window.removeEventListener('pagehide', flushPendingSave);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  // Debounce state persistence to avoid main-thread jank during rapid typing or slider drags
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const res = saveStartpageState(latestStateRef.current);
      if (!res.ok && res.error) {
        notify(res.error);
      }
    }, 250);
  }, [state, notify]);

  // Load live weather when city changes (ignore stale out-of-order responses)
  const loadWeather = useCallback(async (city: WeatherCity, force = false) => {
    const reqId = ++weatherReqIdRef.current;
    setWeatherLoading(true);
    try {
      const snapshot = await fetchLiveWeather(city, force);
      if (reqId !== weatherReqIdRef.current) return;
      setWeather(snapshot);
    } finally {
      if (reqId === weatherReqIdRef.current) {
        setWeatherLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadWeather(state.weatherCity, false);
  }, [state.weatherCity, loadWeather]);

  // Global keyboard shortcuts (Tab to toggle view, / to focus search, Esc to close/focus)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        if (settingsMenuOpen) {
          setSettingsMenuOpen(false);
          return;
        }
        if (bookmarkModalOpen) {
          setBookmarkModalOpen(false);
          return;
        }
        if (dockEditorOpen) {
          setDockEditorOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (viewMode === 'grid' && !isTyping) {
          setIsSearchFocused(false);
          setViewMode('focus');
        }
        return;
      }

      if (isTyping || settingsOpen || bookmarkModalOpen || dockEditorOpen || settingsMenuOpen) {
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        setIsSearchFocused(false);
        setViewMode((prev) => (prev === 'focus' ? 'grid' : 'focus'));
      } else if (event.key === '/') {
        event.preventDefault();
        setViewMode('focus');
        window.setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, bookmarkModalOpen, dockEditorOpen, settingsMenuOpen, viewMode]);

  // Close top-right settings menu popover on outside click
  useEffect(() => {
    if (!settingsMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setSettingsMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [settingsMenuOpen]);

  const toggleViewMode = useCallback(() => {
    setIsSearchFocused(false);
    setViewMode((prev) => (prev === 'focus' ? 'grid' : 'focus'));
  }, []);

  const openSettingsAt = useCallback((tab: SettingsTab) => {
    setSettingsMenuOpen(false);
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const handleUpdateWallpaper = useCallback((patch: Partial<WallpaperConfig>) => {
    setState((prev) => ({
      ...prev,
      wallpaper: { ...prev.wallpaper, ...patch },
    }));
  }, []);

  const handleShuffleWallpaper = useCallback(() => {
    const candidates = WALLPAPER_PRESETS.filter(
      (preset) => !(state.wallpaper.type === 'preset' && state.wallpaper.value === preset.id)
    );
    const pool = candidates.length > 0 ? candidates : WALLPAPER_PRESETS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    handleUpdateWallpaper({ type: 'preset', value: picked.id });
    notify(`已切换壁纸：${picked.name}`);
  }, [state.wallpaper.type, state.wallpaper.value, handleUpdateWallpaper, notify]);

  const handleRecordSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setState((prev) => {
      const deduped = [clean, ...prev.searchHistory.filter((item) => item !== clean)].slice(0, 12);
      return { ...prev, searchHistory: deduped };
    });
  }, []);

  const handleRemoveSearchHistory = useCallback((term: string) => {
    setState((prev) => ({
      ...prev,
      searchHistory: prev.searchHistory.filter((item) => item !== term),
    }));
  }, []);

  const handleClearSearchHistory = useCallback(() => {
    setState((prev) => ({ ...prev, searchHistory: [] }));
    notify('已清空搜索历史');
  }, [notify]);

  const handleAddGroup = useCallback(
    (name: string) => {
      const id = `grp-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        bookmarkGroups: [...prev.bookmarkGroups, { id, name }],
        activeGroupId: id,
      }));
      setGridSection('bookmarks');
      notify(`已创建分组「${name}」`);
    },
    [notify]
  );

  const handleDeleteGroup = useCallback(
    (groupId: string) => {
      setState((prev) => {
        if (prev.bookmarkGroups.length <= 1) return prev;
        const remainingGroups = prev.bookmarkGroups.filter((g) => g.id !== groupId);
        const nextActive =
          prev.activeGroupId === groupId ? remainingGroups[0].id : prev.activeGroupId;
        const remainingBookmarks = prev.bookmarks.filter((bm) => bm.groupId !== groupId);
        const remainingIds = new Set(remainingBookmarks.map((bm) => bm.id));
        return {
          ...prev,
          bookmarkGroups: remainingGroups,
          activeGroupId: nextActive,
          bookmarks: remainingBookmarks,
          dockBookmarkIds: prev.dockBookmarkIds.filter((id) => remainingIds.has(id)),
        };
      });
      notify('已删除该分组');
    },
    [notify]
  );

  const handleSaveBookmark = useCallback(
    (bookmarkData: Omit<BookmarkItem, 'id'>, editingId?: string, pinToDock?: boolean) => {
      if (editingId) {
        setState((prev) => {
          let nextDockIds = prev.dockBookmarkIds;
          if (typeof pinToDock === 'boolean') {
            const exists = prev.dockBookmarkIds.includes(editingId);
            if (pinToDock && !exists) {
              nextDockIds = [...prev.dockBookmarkIds, editingId].slice(0, 12);
            } else if (!pinToDock && exists) {
              nextDockIds = prev.dockBookmarkIds.filter((id) => id !== editingId);
            }
          }
          return {
            ...prev,
            bookmarks: prev.bookmarks.map((item) =>
              item.id === editingId ? { ...bookmarkData, id: editingId } : item
            ),
            dockBookmarkIds: nextDockIds,
          };
        });
        notify('已保存网址修改');
      } else {
        const newItem: BookmarkItem = {
          ...bookmarkData,
          id: `bm-${Date.now()}`,
        };
        setState((prev) => {
          const shouldPin = Boolean(pinToDock);
          const nextDockIds =
            shouldPin && prev.dockBookmarkIds.length < 12
              ? [...prev.dockBookmarkIds, newItem.id]
              : prev.dockBookmarkIds;
          return {
            ...prev,
            activeGroupId: bookmarkData.groupId,
            bookmarks: [...prev.bookmarks, newItem],
            dockBookmarkIds: nextDockIds,
          };
        });
        setGridSection('bookmarks');
        notify(
          pinToDock
            ? `已添加「${bookmarkData.title}」并固定到底部捷径坞`
            : `已添加「${bookmarkData.title}」`
        );
      }
    },
    [notify]
  );

  const handleDeleteBookmark = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((item) => item.id !== id),
        dockBookmarkIds: prev.dockBookmarkIds.filter((dockId) => dockId !== id),
      }));
      notify('已移除快捷网址');
    },
    [notify]
  );

  const handleTogglePinDockBookmark = useCallback(
    (bookmarkId: string) => {
      setState((prev) => {
        const exists = prev.dockBookmarkIds.includes(bookmarkId);
        if (exists) {
          return {
            ...prev,
            dockBookmarkIds: prev.dockBookmarkIds.filter((id) => id !== bookmarkId),
          };
        }
        if (prev.dockBookmarkIds.length >= 12) {
          notify('底部捷径坞最多可固定 12 个快捷网址');
          return prev;
        }
        return {
          ...prev,
          dockBookmarkIds: [...prev.dockBookmarkIds, bookmarkId],
        };
      });
    },
    [notify]
  );

  const handleRemoveFromDock = useCallback(
    (bookmarkId: string) => {
      setState((prev) => ({
        ...prev,
        dockBookmarkIds: prev.dockBookmarkIds.filter((id) => id !== bookmarkId),
      }));
      notify('已从底部捷径坞移除');
    },
    [notify]
  );

  const handleReorderDock = useCallback((sourceId: string, targetId: string) => {
    setState((prev) => {
      const list = [...prev.dockBookmarkIds];
      const fromIndex = list.indexOf(sourceId);
      const toIndex = list.indexOf(targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return prev;
      const [moved] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, moved);
      return { ...prev, dockBookmarkIds: list };
    });
  }, []);

  const handleMoveDockItem = useCallback((bookmarkId: string, direction: -1 | 1) => {
    setState((prev) => {
      const list = [...prev.dockBookmarkIds];
      const idx = list.indexOf(bookmarkId);
      const targetIdx = idx + direction;
      if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return prev;
      [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
      return { ...prev, dockBookmarkIds: list };
    });
  }, []);

  const handleToggleDockTool = useCallback((tool: 'shuffle' | 'wallpaper') => {
    setState((prev) =>
      tool === 'shuffle'
        ? { ...prev, dockShowShuffle: !prev.dockShowShuffle }
        : { ...prev, dockShowWallpaper: !prev.dockShowWallpaper }
    );
  }, []);

  const handleResetDock = useCallback(() => {
    setState((prev) => {
      const firstGroupId = prev.bookmarkGroups[0]?.id;
      const primaryIds = prev.bookmarks
        .filter((bm) => bm.groupId === firstGroupId)
        .slice(0, 8)
        .map((bm) => bm.id);
      const fallbackIds =
        primaryIds.length > 0 ? primaryIds : prev.bookmarks.slice(0, 8).map((bm) => bm.id);
      return {
        ...prev,
        dockBookmarkIds: fallbackIds,
        dockShowShuffle: true,
        dockShowWallpaper: true,
      };
    });
    notify('已恢复底部捷径坞默认内容');
  }, [notify]);

  const handleReorderBookmark = useCallback((sourceId: string, targetId: string) => {
    setState((prev) => {
      const list = [...prev.bookmarks];
      const fromIndex = list.findIndex((item) => item.id === sourceId);
      const toIndex = list.findIndex((item) => item.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const [moved] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, moved);
      return { ...prev, bookmarks: list };
    });
  }, []);

  const handleMoveBookmark = useCallback((id: string, direction: -1 | 1) => {
    setState((prev) => {
      const target = prev.bookmarks.find((item) => item.id === id);
      if (!target) return prev;

      const groupIds = prev.bookmarks
        .filter((item) => item.groupId === target.groupId)
        .map((item) => item.id);
      const posInGroup = groupIds.indexOf(id);
      const swapPos = posInGroup + direction;
      if (swapPos < 0 || swapPos >= groupIds.length) return prev;

      const swapId = groupIds[swapPos];
      const next = [...prev.bookmarks];
      const indexA = next.findIndex((item) => item.id === id);
      const indexB = next.findIndex((item) => item.id === swapId);
      [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
      return { ...prev, bookmarks: next };
    });
  }, []);

  const handleMoveWidget = useCallback(
    (id: WidgetType, direction: -1 | 1, enabledOnly = false) => {
      setState((prev) => {
        const list = [...prev.widgets];
        if (enabledOnly) {
          const enabledIds = list.filter((w) => w.enabled).map((w) => w.id);
          const pos = enabledIds.indexOf(id);
          const swapPos = pos + direction;
          if (pos === -1 || swapPos < 0 || swapPos >= enabledIds.length) return prev;
          const idxA = list.findIndex((w) => w.id === id);
          const idxB = list.findIndex((w) => w.id === enabledIds[swapPos]);
          [list[idxA], list[idxB]] = [list[idxB], list[idxA]];
          return { ...prev, widgets: list };
        }
        const idx = list.findIndex((w) => w.id === id);
        const targetIdx = idx + direction;
        if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return prev;
        [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
        return { ...prev, widgets: list };
      });
    },
    []
  );

  const handleReorderWidget = useCallback((sourceId: WidgetType, targetId: WidgetType) => {
    setState((prev) => {
      const list = [...prev.widgets];
      const fromIndex = list.findIndex((w) => w.id === sourceId);
      const toIndex = list.findIndex((w) => w.id === targetId);
      if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return prev;
      const [moved] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, moved);
      return { ...prev, widgets: list };
    });
  }, []);

  const handleUpdateWidgetPosition = useCallback((id: WidgetType, pos: WidgetPosition) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) =>
        w.id === id
          ? {
              ...w,
              position: {
                x: Math.round(Math.max(0, pos.x)),
                y: Math.round(Math.max(0, pos.y)),
              },
            }
          : w
      ),
    }));
  }, []);

  const handleToggleWidgetSpan = useCallback((id: WidgetType) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) =>
        w.id === id ? { ...w, colSpan: w.colSpan === 2 ? 1 : 2 } : w
      ),
    }));
  }, []);

  const handleResetWidgetLayout = useCallback(() => {
    setState((prev) => {
      const enabledMap = new Map(prev.widgets.map((w) => [w.id, w.enabled]));
      return {
        ...prev,
        widgets: DEFAULT_WIDGETS.map((w) => ({
          ...w,
          enabled: enabledMap.get(w.id) ?? w.enabled,
          colSpan: 1,
          position: w.position ? { ...w.position } : { x: 0, y: 0 },
        })),
      };
    });
    notify('已恢复小组件默认位置与宽度');
  }, [notify]);

  const activeQuote = state.customQuote.trim()
    ? { text: state.customQuote.trim(), author: '' }
    : CURATED_QUOTES[quoteIndex % CURATED_QUOTES.length];

  const handleNextQuote = useCallback(() => {
    setQuoteIndex((prev) => (prev + 1) % CURATED_QUOTES.length);
  }, []);

  const handleCopyFocusQuote = async () => {
    const text = activeQuote.author
      ? `${activeQuote.text} —— ${activeQuote.author}`
      : activeQuote.text;
    const ok = await copyToClipboard(text);
    notify(ok ? '已复制每日一言' : '复制失败');
  };

  const bookmarkById = new Map(state.bookmarks.map((item) => [item.id, item]));
  const dockBookmarks = state.dockBookmarkIds
    .map((id) => bookmarkById.get(id))
    .filter((item): item is BookmarkItem => Boolean(item));

  const isGrid = viewMode === 'grid';

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-x-hidden text-white">
        {/* Global continuous-curvature squircle clipPath (objectBoundingBox normalized) */}
        <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
          <defs>
            <clipPath id="cleartab-squircle" clipPathUnits="objectBoundingBox">
              <path d="M 0.32,0 L 0.68,0 C 0.895,0 1,0.105 1,0.32 L 1,0.68 C 1,0.895 0.895,1 0.68,1 L 0.32,1 C 0.105,1 0,0.895 0,0.68 L 0,0.32 C 0,0.105 0.105,0 0.32,0 Z" />
            </clipPath>
          </defs>
        </svg>

        <WallpaperBackdrop
          wallpaper={state.wallpaper}
          viewMode={viewMode}
          isSearchFocused={isSearchFocused}
          blurOnSearchFocus={state.blurOnSearchFocus}
        />
        <AmbientOverlay effect={state.ambientEffect} />

        {/* Ultra-quiet Floating Corner Controls (No heavy boxes, pure LimeStart clarity) */}
        <header className="relative z-20 flex items-center justify-between px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center gap-2">
            {!isGrid && state.showFocusWeather && weather && (
              <motion.button
                type="button"
                animate={{ opacity: isSearchFocused ? 0.45 : 0.85 }}
                whileHover={{ opacity: 1 }}
                transition={TRANSITION_FAST}
                onClick={() => {
                  setIsSearchFocused(false);
                  setGridSection('widgets');
                  setViewMode('grid');
                }}
                title="点击查看完整天气与桌面组件"
                className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs sm:text-[13px] text-white drop-shadow-[0_1px_6px_rgba(2,6,23,0.4)] transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                <WeatherIcon
                  code={weather.weatherCode}
                  isDay={weather.isDay}
                  className="h-3.5 w-3.5 text-white/90"
                />
                <span>{state.weatherCity.name}</span>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <span className="font-mono-num">{weather.temperature}°</span>
                <span className="hidden sm:inline opacity-80">
                  {describeWeatherCode(weather.weatherCode).label}
                </span>
              </motion.button>
            )}

            {/* Quiet Active Pomodoro Indicator (Only appears while a timer session is active) */}
            <AnimatePresence>
              {pomodoro.isActiveSession && (
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: isSearchFocused && !isGrid ? 0.55 : 0.92, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={TRANSITION_FAST}
                  className="glass-popover flex items-center gap-1 rounded-full border border-white/18 bg-slate-950/32 pl-2.5 pr-1 py-1 text-xs text-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchFocused(false);
                      setGridSection('widgets');
                      setViewMode('grid');
                    }}
                    title="查看专注番茄钟"
                    className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Timer
                      className={`h-3.5 w-3.5 ${
                        pomodoro.mode === 'focus' ? 'text-lime-300' : 'text-sky-300'
                      }`}
                    />
                    <span className="hidden sm:inline text-white/75">
                      {POMODORO_MODES[pomodoro.mode].label}
                    </span>
                    <span className="font-mono-num font-medium">{pomodoro.formattedTime}</span>
                  </button>
                  <button
                    type="button"
                    onClick={pomodoro.toggleRun}
                    aria-label={pomodoro.isRunning ? '暂停专注计时' : '继续专注计时'}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-white/12 text-white/90 transition-colors hover:bg-white/25 cursor-pointer"
                  >
                    {pomodoro.isRunning ? (
                      <Pause className="h-2.5 w-2.5" />
                    ) : (
                      <Play className="h-2.5 w-2.5 fill-current" />
                    )}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleViewMode}
              title={isGrid ? '返回搜索视图 (Esc)' : '打开网址图标网格 (Tab)'}
              aria-label={isGrid ? '返回搜索视图' : '打开网址图标网格'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 cursor-pointer ${
                isGrid
                  ? 'text-white hover:bg-white/12'
                  : 'text-white/65 hover:bg-white/12 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-[18px] w-[18px]" />
            </button>

            <div ref={settingsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsMenuOpen((prev) => !prev)}
                title="设置菜单"
                aria-label="打开设置菜单"
                aria-expanded={settingsMenuOpen}
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 cursor-pointer ${
                  settingsMenuOpen
                    ? 'bg-white/18 text-white'
                    : 'text-white/65 hover:bg-white/12 hover:text-white'
                }`}
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>

              {/* LimeStart-style crisp floating popover menu (Screenshot 1) */}
              <AnimatePresence>
                {settingsMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_FLUID }}
                    style={{ transformOrigin: 'top right' }}
                    role="menu"
                    className="glass-popover absolute right-0 top-11 z-40 w-[204px] rounded-[18px] bg-white/88 p-2 text-slate-900 shadow-[0_16px_44px_rgba(2,6,23,0.22)] ring-1 ring-black/[0.06] dark:bg-[#1a1d24]/88 dark:text-slate-100 dark:ring-white/[0.1]"
                  >
                    {(
                      [
                        { tab: 'general', label: '常规设置', Icon: Settings },
                        { tab: 'engines', label: '搜索引擎偏好', Icon: Search },
                        { tab: 'wallpaper', label: '壁纸偏好', Icon: ImageIcon },
                      ] as const
                    ).map(({ tab, label, Icon }) => (
                      <button
                        key={tab}
                        type="button"
                        role="menuitem"
                        onClick={() => openSettingsAt(tab)}
                        className="flex w-full items-center gap-3 rounded-[11px] px-3 py-2.5 text-left text-[13.5px] font-normal text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Icon className="h-[17px] w-[17px] text-slate-400 dark:text-slate-500" />
                        <span>{label}</span>
                      </button>
                    ))}

                    <div className="my-1.5 border-t border-slate-100 dark:border-white/[0.08]" />

                    {(
                      [
                        { tab: 'widgets', label: '桌面组件', Icon: LayoutGrid },
                        { tab: 'data', label: '备份与快捷键', Icon: Database },
                      ] as const
                    ).map(({ tab, label, Icon }) => (
                      <button
                        key={tab}
                        type="button"
                        role="menuitem"
                        onClick={() => openSettingsAt(tab)}
                        className="flex w-full items-center gap-3 rounded-[11px] px-3 py-2.5 text-left text-[13.5px] font-normal text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Icon className="h-[17px] w-[17px] text-slate-400 dark:text-slate-500" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Unified Airy Dual-Mode Stage (Double-click empty canvas to switch Focus <-> Grid) */}
        <main
          onDoubleClick={(e) => {
            if (e.target === e.currentTarget) {
              toggleViewMode();
            }
          }}
          className="relative z-10 mx-auto flex w-full max-w-[1040px] flex-1 flex-col items-center px-5 pb-5 sm:px-8"
        >
          {/* Persistent Clock Anchor — glides gently without ever unmounting */}
          <motion.div
            layout="position"
            transition={SPRING_SMOOTH}
            className={`relative z-20 flex w-full flex-col items-center ${
              isGrid ? 'mt-[3vh] sm:mt-[5vh]' : 'mt-[10vh] sm:mt-[12vh]'
            }`}
          >
            <ClockHero
              clock={state.clock}
              viewMode={viewMode}
              isSearchFocused={isSearchFocused}
              onToggleMode={toggleViewMode}
              onUpdateClock={(patch) =>
                setState((prev) => ({
                  ...prev,
                  clock: { ...prev.clock, ...patch },
                }))
              }
            />
          </motion.div>

          {/* Center Swappable Body: Liquid Search Pill (Focus) vs Airy White-Tile Grid / Widgets (Grid) */}
          <div className="relative z-20 mt-6 flex w-full flex-1 flex-col items-center">
            <AnimatePresence mode="wait" initial={false}>
              {!isGrid ? (
                <motion.div
                  key="body-focus-search"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_FLUID }}
                  className="w-full"
                >
                  <OmniSearch
                    engines={state.engines}
                    activeEngineId={state.activeEngineId}
                    bookmarks={state.bookmarks}
                    groups={state.bookmarkGroups}
                    viewMode="focus"
                    isSearchFocused={isSearchFocused}
                    inputRef={searchInputRef}
                    searchHistory={state.searchHistory}
                    enableSearchHistory={state.enableSearchHistory}
                    autoClearSearch={state.autoClearSearch}
                    tabSwitchesEngine={state.tabSwitchesEngine}
                    onSearchFocusChange={setIsSearchFocused}
                    onSelectEngine={(engineId) =>
                      setState((prev) => ({ ...prev, activeEngineId: engineId }))
                    }
                    onRecordSearchHistory={handleRecordSearchHistory}
                    onRemoveSearchHistory={handleRemoveSearchHistory}
                    onClearSearchHistory={handleClearSearchHistory}
                    onOpenEngineSettings={() => openSettingsAt('engines')}
                    onNotify={notify}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="body-grid-stage"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.26, ease: EASE_FLUID }}
                  className="flex w-full flex-col items-center pb-8"
                >
                  <BookmarkGrid
                    groups={state.bookmarkGroups}
                    activeGroupId={state.activeGroupId}
                    showWidgetsTab={true}
                    isWidgetsTabActive={gridSection === 'widgets'}
                    bookmarks={state.bookmarks}
                    gridColumns={state.gridColumns}
                    onSelectGroup={(groupId) => {
                      setGridSection('bookmarks');
                      setState((prev) => ({ ...prev, activeGroupId: groupId }));
                    }}
                    onSelectWidgetsTab={() => setGridSection('widgets')}
                    onAddGroup={handleAddGroup}
                    onDeleteGroup={handleDeleteGroup}
                    onAddBookmarkClick={() => {
                      setEditingBookmark(null);
                      setBookmarkDefaultPinToDock(false);
                      setBookmarkModalOpen(true);
                    }}
                    onEditBookmark={(bm) => {
                      setEditingBookmark(bm);
                      setBookmarkDefaultPinToDock(false);
                      setBookmarkModalOpen(true);
                    }}
                    onDeleteBookmark={handleDeleteBookmark}
                    onReorderBookmark={handleReorderBookmark}
                    onMoveBookmark={handleMoveBookmark}
                    onNotify={notify}
                  />

                  {gridSection === 'widgets' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: EASE_FLUID }}
                      className="w-full max-w-[940px]"
                    >
                      <DesktopWidgets
                        widgets={state.widgets}
                        layoutMode={state.widgetLayoutMode}
                        dragEnabled={state.widgetDragEnabled}
                        todos={state.todos}
                        noteContent={state.noteContent}
                        weatherCity={state.weatherCity}
                        weather={weather}
                        weatherLoading={weatherLoading}
                        quoteIndex={quoteIndex}
                        customQuote={state.customQuote}
                        pomodoro={pomodoro}
                        onToggleTodo={(id) =>
                          setState((prev) => ({
                            ...prev,
                            todos: prev.todos.map((t) =>
                              t.id === id ? { ...t, done: !t.done } : t
                            ),
                          }))
                        }
                        onAddTodo={(text) =>
                          setState((prev) => ({
                            ...prev,
                            todos: [
                              {
                                id: `td-${Date.now()}`,
                                text,
                                done: false,
                                createdAt: Date.now(),
                              },
                              ...prev.todos,
                            ],
                          }))
                        }
                        onDeleteTodo={(id) =>
                          setState((prev) => ({
                            ...prev,
                            todos: prev.todos.filter((t) => t.id !== id),
                          }))
                        }
                        onClearDoneTodos={() =>
                          setState((prev) => ({
                            ...prev,
                            todos: prev.todos.filter((t) => !t.done),
                          }))
                        }
                        onUpdateNote={(content) =>
                          setState((prev) => ({ ...prev, noteContent: content }))
                        }
                        onSelectCity={(city) => {
                          setState((prev) => ({ ...prev, weatherCity: city }));
                          notify(`天气城市已切换至 ${city.name}`);
                        }}
                        onRefreshWeather={() => {
                          void loadWeather(state.weatherCity, true);
                          notify('已刷新实时天气');
                        }}
                        onNextQuote={handleNextQuote}
                        onSaveCustomQuote={(customQuote) =>
                          setState((prev) => ({ ...prev, customQuote }))
                        }
                        onMoveWidget={(id, dir) => handleMoveWidget(id, dir, true)}
                        onReorderWidget={handleReorderWidget}
                        onUpdateWidgetPosition={handleUpdateWidgetPosition}
                        onToggleWidgetSpan={handleToggleWidgetSpan}
                        onChangeLayoutMode={(mode) => {
                          setState((prev) => ({ ...prev, widgetLayoutMode: mode }));
                          notify(
                            mode === 'free'
                              ? '已切换为自由摆放模式，拖动卡片顶部即可定位'
                              : '已切换为智能网格排版'
                          );
                        }}
                        onToggleDragEnabled={() => {
                          setState((prev) => {
                            const next = !prev.widgetDragEnabled;
                            notify(next ? '已解锁小组件移动' : '已锁定小组件位置');
                            return { ...prev, widgetDragEnabled: next };
                          });
                        }}
                        onResetWidgetLayout={handleResetWidgetLayout}
                        onOpenWidgetSettings={() => openSettingsAt('widgets')}
                        onNotify={notify}
                      />
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Persistent Bottom Footer: Quiet Quote (Focus) + Floating Dock (Both Modes) */}
          <footer className="relative z-20 mt-auto flex w-full max-w-3xl flex-col items-center gap-3.5 pt-6">
            <AnimatePresence>
              {!isGrid && state.showFocusQuote && (
                <motion.div
                  key="focus-quote"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: isSearchFocused ? 0.55 : 0.88, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={TRANSITION_FAST}
                  className="group flex max-w-full items-center gap-2 text-center text-xs sm:text-[13px] text-white drop-shadow-[0_1px_8px_rgba(2,6,23,0.5)]"
                >
                  <AnimatePresence mode="wait">
                    <motion.button
                      key={activeQuote.text}
                      type="button"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={TRANSITION_FAST}
                      onClick={handleNextQuote}
                      title="点击切换下一句"
                      className="truncate transition-colors hover:text-white cursor-pointer"
                    >
                      「 {activeQuote.text} 」
                      {activeQuote.author ? ` —— ${activeQuote.author}` : ''}
                    </motion.button>
                  </AnimatePresence>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => void handleCopyFocusQuote()}
                      aria-label="复制一言"
                      className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/15 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextQuote}
                      aria-label="切换下一句"
                      className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/15 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {state.showFocusDock && (
              <FocusDock
                bookmarks={dockBookmarks}
                showShuffle={state.dockShowShuffle}
                showWallpaper={state.dockShowWallpaper}
                isSearchFocused={isSearchFocused}
                isGridActive={isGrid}
                onToggleGrid={toggleViewMode}
                onShuffleWallpaper={handleShuffleWallpaper}
                onOpenWallpaper={() => openSettingsAt('wallpaper')}
                onEditBookmark={(bm) => {
                  setEditingBookmark(bm);
                  setBookmarkDefaultPinToDock(false);
                  setBookmarkModalOpen(true);
                }}
                onAddDockBookmark={() => {
                  setEditingBookmark(null);
                  setBookmarkDefaultPinToDock(true);
                  setBookmarkModalOpen(true);
                }}
                onRemoveFromDock={handleRemoveFromDock}
                onReorderDock={handleReorderDock}
                onToggleTool={handleToggleDockTool}
                onOpenDockManager={() => setDockEditorOpen(true)}
              />
            )}
          </footer>
        </main>

        {/* Settings Drawer */}
        <SettingsDrawer
          isOpen={settingsOpen}
          activeTab={settingsTab}
          state={state}
          onChangeTab={setSettingsTab}
          onClose={() => setSettingsOpen(false)}
          onUpdateWallpaper={handleUpdateWallpaper}
          onUpdateState={setState}
          onMoveWidget={(id, dir) => handleMoveWidget(id, dir, false)}
          onReorderWidget={handleReorderWidget}
          onUpdateWidgetPosition={handleUpdateWidgetPosition}
          onToggleWidgetSpan={handleToggleWidgetSpan}
          onResetWidgetLayout={handleResetWidgetLayout}
          onOpenDockEditor={() => setDockEditorOpen(true)}
          onImportState={(next) => {
            setState(next);
            setViewMode(next.defaultViewMode);
          }}
          onResetDefaults={() => {
            setState(DEFAULT_STATE);
            setViewMode(DEFAULT_STATE.defaultViewMode);
            notify('已恢复初始默认配置');
          }}
          onNotify={notify}
        />

        {/* Dock Editor Modal */}
        <DockEditorModal
          isOpen={dockEditorOpen}
          bookmarks={state.bookmarks}
          groups={state.bookmarkGroups}
          dockBookmarkIds={state.dockBookmarkIds}
          dockShowShuffle={state.dockShowShuffle}
          dockShowWallpaper={state.dockShowWallpaper}
          onClose={() => setDockEditorOpen(false)}
          onTogglePinBookmark={handleTogglePinDockBookmark}
          onReorderDock={handleReorderDock}
          onMoveDockItem={handleMoveDockItem}
          onEditBookmark={(bm) => {
            setEditingBookmark(bm);
            setBookmarkDefaultPinToDock(false);
            setBookmarkModalOpen(true);
          }}
          onAddDockBookmark={() => {
            setEditingBookmark(null);
            setBookmarkDefaultPinToDock(true);
            setBookmarkModalOpen(true);
          }}
          onToggleTool={handleToggleDockTool}
          onResetDock={handleResetDock}
        />

        {/* Bookmark Add / Edit Modal */}
        <BookmarkModal
          isOpen={bookmarkModalOpen}
          editingBookmark={editingBookmark}
          groups={state.bookmarkGroups}
          defaultGroupId={state.activeGroupId}
          isPinnedToDock={
            editingBookmark ? state.dockBookmarkIds.includes(editingBookmark.id) : false
          }
          defaultPinToDock={bookmarkDefaultPinToDock}
          onClose={() => setBookmarkModalOpen(false)}
          onSave={handleSaveBookmark}
          onDelete={handleDeleteBookmark}
        />

        {/* Crisp Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key={toastMessage}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={TRANSITION_FAST}
              className="glass-popover fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-white/16 bg-slate-900/78 px-4 py-2 text-xs font-medium text-white shadow-xl"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
