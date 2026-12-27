import {
  ArrowUpRight,
  Calculator,
  Check,
  Copy,
  Globe,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, KeyboardEvent, RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkGroup, BookmarkItem, SearchEngine, ViewMode } from '../types/startpage';
import {
  evaluateMathExpression,
  getDisplayHost,
  normalizeDirectUrl,
} from '../utils/calculator';
import { EASE_FLUID, TRANSITION_FAST } from '../utils/motion';
import { SearchEngineIcon } from './SearchEngineIcon';

interface OmniSearchProps {
  engines: SearchEngine[];
  activeEngineId: string;
  bookmarks: BookmarkItem[];
  groups: BookmarkGroup[];
  viewMode: ViewMode;
  isSearchFocused: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSearchFocusChange: (focused: boolean) => void;
  onSelectEngine: (engineId: string) => void;
  onOpenEngineSettings: () => void;
  onNotify: (message: string) => void;
}

function navigateNewTab(url: string) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * LimeStart-grade liquid frosted glass search bar:
 * - Idle: pure translucent pill showing only centered "搜索" (zero visual clutter)
 * - Focused: smoothly widens into luminous frosted white with monochrome engine icon + lime search icon
 */
export function OmniSearch({
  engines,
  activeEngineId,
  bookmarks,
  groups,
  isSearchFocused,
  inputRef,
  onSearchFocusChange,
  onSelectEngine,
  onOpenEngineSettings,
  onNotify,
}: OmniSearchProps) {
  const [query, setQuery] = useState('');
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [copiedCalc, setCopiedCalc] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);

  const activeEngine = useMemo(
    () => engines.find((e) => e.id === activeEngineId) ?? engines[0],
    [engines, activeEngineId]
  );

  const groupNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of groups) map.set(g.id, g.name);
    return map;
  }, [groups]);

  const calcResult = useMemo(() => evaluateMathExpression(query), [query]);
  const directUrl = useMemo(() => normalizeDirectUrl(query), [query]);

  const matchedBookmarks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 1) return [];
    return bookmarks
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          getDisplayHost(item.url).toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [query, bookmarks]);

  const hasDropdown =
    isSearchFocused &&
    !engineMenuOpen &&
    query.trim().length > 0 &&
    (Boolean(calcResult) || Boolean(directUrl) || matchedBookmarks.length > 0);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setEngineMenuOpen(false);
        onSearchFocusChange(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [onSearchFocusChange]);

  // Global Alt+1 .. Alt+9 quick engine switch
  useEffect(() => {
    const handleAltSwitch = (event: globalThis.KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      const digit = Number(event.key);
      if (digit >= 1 && digit <= 9 && digit <= engines.length) {
        event.preventDefault();
        const nextEngine = engines[digit - 1];
        onSelectEngine(nextEngine.id);
        setEngineMenuOpen(false);
        onNotify(`已切换搜索引擎：${nextEngine.name}`);
      }
    };
    window.addEventListener('keydown', handleAltSwitch);
    return () => window.removeEventListener('keydown', handleAltSwitch);
  }, [engines, onSelectEngine, onNotify]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  const handleCopyCalc = async () => {
    if (!calcResult) return;
    try {
      await navigator.clipboard.writeText(calcResult);
      setCopiedCalc(true);
      onNotify(`已复制计算结果：${calcResult}`);
      window.setTimeout(() => setCopiedCalc(false), 1600);
    } catch {
      onNotify(`计算结果：${calcResult}`);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (activeIndex >= 0 && activeIndex < matchedBookmarks.length) {
      navigateNewTab(matchedBookmarks[activeIndex].url);
      setQuery('');
      return;
    }

    if (calcResult && !directUrl) {
      void handleCopyCalc();
      return;
    }

    if (directUrl) {
      navigateNewTab(directUrl);
      setQuery('');
      return;
    }

    const searchUrl = activeEngine.urlTemplate.replace('{q}', encodeURIComponent(trimmed));
    navigateNewTab(searchUrl);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setQuery('');
      setEngineMenuOpen(false);
      onSearchFocusChange(false);
      inputRef.current?.blur();
      return;
    }

    if (!matchedBookmarks.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % matchedBookmarks.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? matchedBookmarks.length - 1 : prev - 1));
    }
  };

  const isElevated = isSearchFocused || engineMenuOpen;

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto transition-[max-width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] w-full ${
        isElevated ? 'max-w-[560px]' : 'max-w-[440px]'
      }`}
    >
      <form
        onSubmit={handleSubmit}
        className={`relative flex h-[44px] items-center rounded-full backdrop-blur-2xl transition-[background-color,box-shadow,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isElevated
            ? 'bg-white/95 text-slate-900 shadow-[0_12px_36px_rgba(2,6,23,0.26)]'
            : 'bg-white/28 text-white hover:bg-white/36 shadow-[0_6px_24px_rgba(2,6,23,0.16)]'
        }`}
      >
        {/* Left Engine Button — Smoothly fades in on focus, completely hidden when idle for pure clarity */}
        <button
          type="button"
          tabIndex={isElevated ? 0 : -1}
          onClick={() => {
            const nextOpen = !engineMenuOpen;
            setEngineMenuOpen(nextOpen);
            if (nextOpen) onSearchFocusChange(true);
          }}
          title={`当前引擎：${activeEngine.name}（点击切换或按 Alt+1~${Math.min(engines.length, 9)}）`}
          aria-label="切换搜索引擎"
          aria-expanded={engineMenuOpen}
          className={`flex h-full w-12 shrink-0 items-center justify-center rounded-l-full pl-1 transition-opacity duration-200 focus-visible:outline-none cursor-pointer ${
            isElevated
              ? 'opacity-100 text-slate-600 hover:text-slate-900'
              : 'pointer-events-none opacity-0'
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activeEngine.id}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: EASE_FLUID }}
              className="flex items-center justify-center"
            >
              <SearchEngineIcon
                engineId={activeEngine.id}
                shortLabel={activeEngine.shortLabel}
                className="h-[18px] w-[18px]"
              />
            </motion.span>
          </AnimatePresence>
        </button>

        {/* Centered idle "搜索" overlay that dissolves seamlessly when focused */}
        <div className="relative flex flex-1 items-center">
          {!query && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 flex items-center justify-center text-sm tracking-wide text-white/92 drop-shadow-[0_1px_4px_rgba(2,6,23,0.2)] transition-opacity duration-200 ${
                isElevated ? 'opacity-0' : 'opacity-100'
              }`}
            >
              搜索
            </span>
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              onSearchFocusChange(true);
              setEngineMenuOpen(false);
            }}
            onKeyDown={handleKeyDown}
            placeholder={isElevated ? activeEngine.placeholder : ''}
            aria-label="全能搜索框"
            autoComplete="off"
            className={`h-[44px] w-full bg-transparent px-1 text-[14.5px] focus:outline-none transition-colors duration-200 ${
              isElevated
                ? 'text-slate-900 placeholder:text-slate-400'
                : 'cursor-pointer text-white placeholder:text-transparent'
            }`}
          />
        </div>

        {/* Clear button */}
        <AnimatePresence>
          {query && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={TRANSITION_FAST}
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="清空输入"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Right Lime Search Icon — Smoothly fades in on focus */}
        <button
          type="submit"
          tabIndex={isElevated ? 0 : -1}
          aria-label="执行搜索"
          className={`mr-1 flex h-9 w-10 shrink-0 items-center justify-center rounded-full transition-opacity duration-200 focus-visible:outline-none cursor-pointer ${
            isElevated
              ? 'opacity-100 text-lime-600 hover:bg-lime-500/10 hover:text-lime-700'
              : 'pointer-events-none opacity-0'
          }`}
        >
          <Search className="h-[17px] w-[17px]" />
        </button>
      </form>

      {/* Engine Switcher Dropdown */}
      <AnimatePresence>
        {engineMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={TRANSITION_FAST}
            style={{ transformOrigin: 'top left' }}
            className="absolute left-2 top-[calc(100%+10px)] z-30 w-64 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/96 p-2 text-slate-800 shadow-[0_18px_48px_rgba(2,6,23,0.22)] backdrop-blur-2xl dark:border-slate-700/80 dark:bg-slate-900/96 dark:text-slate-100"
          >
            <div className="space-y-0.5">
              {engines.map((engine, idx) => {
                const selected = engine.id === activeEngine.id;
                return (
                  <button
                    key={engine.id}
                    type="button"
                    onClick={() => {
                      onSelectEngine(engine.id);
                      setEngineMenuOpen(false);
                      inputRef.current?.focus();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150 cursor-pointer ${
                      selected
                        ? 'bg-lime-500/12 font-medium text-slate-950 dark:bg-lime-400/15 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center ${
                          selected
                            ? 'text-lime-600 dark:text-lime-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <SearchEngineIcon
                          engineId={engine.id}
                          shortLabel={engine.shortLabel}
                          className="h-[18px] w-[18px]"
                        />
                      </span>
                      <span className="truncate">{engine.name}</span>
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      {idx < 9 && (
                        <span className="font-mono-num text-xs text-slate-400 dark:text-slate-500">
                          Alt+{idx + 1}
                        </span>
                      )}
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-lime-600 dark:text-lime-400" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-1.5 border-t border-slate-200/80 pt-1.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setEngineMenuOpen(false);
                  onOpenEngineSettings();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span>搜索引擎偏好</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smart Instant Results Dropdown */}
      <AnimatePresence>
        {hasDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={TRANSITION_FAST}
            style={{ transformOrigin: 'top center' }}
            className="absolute inset-x-0 top-[calc(100%+10px)] z-30 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/96 p-2 text-slate-800 shadow-[0_18px_48px_rgba(2,6,23,0.22)] backdrop-blur-2xl dark:border-slate-700/80 dark:bg-slate-900/96 dark:text-slate-100"
          >
            {calcResult && (
              <button
                type="button"
                onClick={() => void handleCopyCalc()}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lime-500/15 text-lime-600 dark:text-lime-400">
                    <Calculator className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono-num text-lg font-medium text-slate-900 dark:text-white truncate">
                      = {calcResult}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      实时计算 · 点击或回车复制结果
                    </div>
                  </div>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-300">
                  {copiedCalc ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-lime-600 dark:text-lime-400" />
                      <span className="text-lime-600 dark:text-lime-400">已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>复制</span>
                    </>
                  )}
                </span>
              </button>
            )}

            {directUrl && (
              <a
                href={directUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setQuery('')}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      直达网址：{getDisplayHost(directUrl)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {directUrl}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            )}

            {matchedBookmarks.length > 0 && (
              <div
                className={
                  calcResult || directUrl
                    ? 'mt-1 border-t border-slate-200/80 pt-1 dark:border-slate-800'
                    : ''
                }
              >
                <div className="px-3 py-1 text-xs text-slate-400">已收藏书签直达</div>
                {matchedBookmarks.map((bm, idx) => (
                  <a
                    key={bm.id}
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setQuery('')}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors duration-150 ${
                      idx === activeIndex
                        ? 'bg-lime-500/15 text-slate-950 dark:text-white'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold text-white"
                        style={{ backgroundColor: bm.color }}
                      >
                        {bm.title.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate font-medium text-slate-900 dark:text-white">
                        {bm.title}
                      </span>
                      <span className="hidden sm:inline truncate text-xs text-slate-400">
                        {groupNameMap.get(bm.groupId) ?? ''} · {getDisplayHost(bm.url)}
                      </span>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
