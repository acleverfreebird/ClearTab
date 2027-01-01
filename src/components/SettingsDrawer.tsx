import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleOff,
  Database,
  Download,
  Flower2,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  Link as LinkIcon,
  Moon,
  Move,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Snowflake,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { DEFAULT_WIDGETS, GRADIENT_PRESETS, WALLPAPER_PRESETS } from '../data/defaults';
import {
  AmbientEffect,
  DrawerTheme,
  SearchEngine,
  StartpageState,
  ViewMode,
  WallpaperConfig,
  WidgetLayoutMode,
  WidgetPosition,
  WidgetType,
} from '../types/startpage';
import {
  EASE_FLUID,
  MODAL_3D_EXIT,
  MODAL_3D_HOVER_CLOSE,
  MODAL_3D_IDLE,
  MODAL_3D_INITIAL,
  SPRING_CRISP,
  SPRING_MODAL,
  TRANSITION_FAST,
} from '../utils/motion';
import {
  compressWallpaperImage,
  exportStateAsJson,
  parseImportedJson,
} from '../utils/storage';
import {
  CLOCK_FONT_OPTIONS,
  CLOCK_WEIGHT_OPTIONS,
  ClockTimeDisplay,
} from './ClockTypography';
import { SearchEngineIcon } from './SearchEngineIcon';

export type SettingsTab = 'general' | 'wallpaper' | 'widgets' | 'engines' | 'data';

interface SettingsDrawerProps {
  isOpen: boolean;
  activeTab: SettingsTab;
  state: StartpageState;
  onChangeTab: (tab: SettingsTab) => void;
  onClose: () => void;
  onUpdateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  onUpdateState: (updater: (prev: StartpageState) => StartpageState) => void;
  onMoveWidget: (id: WidgetType, direction: -1 | 1) => void;
  onReorderWidget: (sourceId: WidgetType, targetId: WidgetType) => void;
  onUpdateWidgetPosition: (id: WidgetType, pos: WidgetPosition) => void;
  onToggleWidgetSpan: (id: WidgetType) => void;
  onResetWidgetLayout: () => void;
  onOpenDockEditor: () => void;
  onImportState: (next: StartpageState) => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

const ENGINE_COLORS = ['#65a30d', '#0284c7', '#2563eb', '#4f46e5', '#db2777', '#ea580c', '#475569'];

const TAB_META: Record<SettingsTab, { title: string; shortLabel: string; Icon: typeof Settings }> = {
  general: { title: '常规设置', shortLabel: '常规', Icon: Settings },
  engines: { title: '搜索引擎偏好', shortLabel: '引擎', Icon: Search },
  wallpaper: { title: '壁纸偏好', shortLabel: '壁纸', Icon: ImageIcon },
  widgets: { title: '桌面组件', shortLabel: '组件', Icon: LayoutGrid },
  data: { title: '备份与快捷键', shortLabel: '数据', Icon: Database },
};

const TAB_ORDER: SettingsTab[] = ['general', 'engines', 'wallpaper', 'widgets', 'data'];

function LimeSwitch({
  checked,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 cursor-pointer ${
        checked ? 'bg-[#6bc219] dark:bg-lime-500' : 'bg-[#d5d7dd] dark:bg-slate-700'
      }`}
    >
      <motion.span
        layout
        transition={SPRING_CRISP}
        className={`block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.22)] ${
          checked ? 'ml-auto' : 'mr-auto'
        }`}
      />
    </button>
  );
}

export function SettingsDrawer({
  isOpen,
  activeTab,
  state,
  onChangeTab,
  onClose,
  onUpdateWallpaper,
  onUpdateState,
  onMoveWidget,
  onReorderWidget,
  onUpdateWidgetPosition,
  onToggleWidgetSpan,
  onResetWidgetLayout,
  onOpenDockEditor,
  onImportState,
  onResetDefaults,
  onNotify,
}: SettingsDrawerProps) {
  const [armedWidgetDragId, setArmedWidgetDragId] = useState<WidgetType | null>(null);
  const [draggingWidgetId, setDraggingWidgetId] = useState<WidgetType | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<WidgetType | null>(null);
  const [urlInput, setUrlInput] = useState(
    state.wallpaper.type === 'url' ? state.wallpaper.value : ''
  );
  const [showUrlForm, setShowUrlForm] = useState(state.wallpaper.type === 'url');
  const [urlValidating, setUrlValidating] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Search filter for General Settings
  const [settingsSearch, setSettingsSearch] = useState('');

  // Sticky collapsing header & LimeStart 3D close-hover anticipation state
  const [scrolled, setScrolled] = useState(false);
  const [isHoveringClose, setIsHoveringClose] = useState(false);

  // Custom engine form
  const [engineName, setEngineName] = useState('');
  const [engineTemplate, setEngineTemplate] = useState('');
  const [engineError, setEngineError] = useState('');

  // Two-step reset confirmation
  const [confirmReset, setConfirmReset] = useState(false);

  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Reset scroll & hover state whenever modal opens or switches page
  useEffect(() => {
    if (!isOpen) {
      setIsHoveringClose(false);
      setScrolled(false);
      return;
    }
    setScrolled(false);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [isOpen, activeTab]);

  const handleUploadWallpaper = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    try {
      const compressed = await compressWallpaperImage(file);
      onUpdateWallpaper({ type: 'upload', value: compressed });
      onNotify('本地壁纸已应用并保存');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '图片处理失败');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleApplyWallpaperUrl = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlError('请输入图片链接地址');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setUrlError('链接需以 http:// 或 https:// 开头');
      return;
    }

    setUrlError('');
    setUrlValidating(true);

    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      setUrlValidating(false);
      onUpdateWallpaper({ type: 'url', value: trimmed });
      onNotify('在线壁纸已生效');
    };
    probe.onerror = () => {
      setUrlValidating(false);
      setUrlError('无法加载该图片链接，请检查地址或跨域限制');
    };
    probe.src = trimmed;
  };

  const handleAddEngine = (event: FormEvent) => {
    event.preventDefault();
    const name = engineName.trim();
    const template = engineTemplate.trim();

    if (!name) {
      setEngineError('请输入引擎名称');
      return;
    }
    if (!template || !/^https?:\/\//i.test(template)) {
      setEngineError('请输入以 http:// 或 https:// 开头的搜索链接模板');
      return;
    }

    const normalizedTemplate = template.includes('{q}')
      ? template
      : `${template}${template.includes('?') ? '&' : '?'}q={q}`;

    const newEngine: SearchEngine = {
      id: `custom-${Date.now()}`,
      name,
      shortLabel: name.slice(0, 2).toUpperCase(),
      urlTemplate: normalizedTemplate,
      placeholder: `使用 ${name} 搜索，或输入算式 / 网址直达`,
      accent: ENGINE_COLORS[state.engines.length % ENGINE_COLORS.length],
      isCustom: true,
    };

    onUpdateState((prev) => ({
      ...prev,
      engines: [...prev.engines, newEngine],
      activeEngineId: newEngine.id,
    }));

    setEngineName('');
    setEngineTemplate('');
    setEngineError('');
    onNotify(`已添加并切换至「${name}」`);
  };

  const handleDeleteEngine = (engineId: string) => {
    if (state.engines.length <= 1) return;
    onUpdateState((prev) => {
      const remaining = prev.engines.filter((e) => e.id !== engineId);
      return {
        ...prev,
        engines: remaining,
        activeEngineId: prev.activeEngineId === engineId ? remaining[0].id : prev.activeEngineId,
      };
    });
    onNotify('已移除搜索引擎');
  };

  const handleImportJsonFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportedJson(String(reader.result ?? ''));
      if (result.error || !result.state) {
        onNotify(result.error ?? '导入失败');
        return;
      }
      onImportState(result.state);
      onNotify('配置备份已成功导入并生效');
    };
    reader.onerror = () => onNotify('读取备份文件失败');
    reader.readAsText(file, 'utf-8');
  };

  const isWallpaperPage = activeTab === 'wallpaper';
  const currentMeta = TAB_META[activeTab];
  const normalizedQuery = settingsSearch.trim().toLowerCase();
  const matchesQuery = (...keywords: string[]) =>
    !normalizedQuery || keywords.some((k) => k.toLowerCase().includes(normalizedQuery));

  const customPreviewSrc =
    state.wallpaper.type === 'upload' || state.wallpaper.type === 'url'
      ? state.wallpaper.value
      : null;

  const ambientOptions: {
    id: AmbientEffect;
    label: string;
    subtitle: string;
    bg: string;
  }[] = [
    {
      id: 'none',
      label: '关闭特效',
      subtitle: '保持纯粹静谧',
      bg: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
    },
    {
      id: 'snow',
      label: '漫天飘雪',
      subtitle: '冬日轻柔落雪',
      bg: 'linear-gradient(145deg, #1e3a5f 0%, #3b6998 55%, #7ea6c8 100%)',
    },
    {
      id: 'lantern',
      label: '节日灯笼',
      subtitle: '顶部红灯轻摇',
      bg: 'linear-gradient(145deg, #450a0a 0%, #991b1b 55%, #d97706 100%)',
    },
    {
      id: 'sakura',
      label: '落樱缤纷',
      subtitle: '春日花瓣飘舞',
      bg: 'linear-gradient(145deg, #831843 0%, #db2777 50%, #fbcfe8 100%)',
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_FLUID }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 p-3.5 sm:p-6 backdrop-blur-[3px] [perspective:1400px]"
          role="dialog"
          aria-modal="true"
          aria-label={currentMeta.title}
          onClick={onClose}
        >
          <motion.section
            initial={MODAL_3D_INITIAL}
            animate={isHoveringClose ? MODAL_3D_HOVER_CLOSE : MODAL_3D_IDLE}
            exit={MODAL_3D_EXIT}
            transition={SPRING_MODAL}
            onClick={(e) => e.stopPropagation()}
            style={{ transformStyle: 'preserve-3d' }}
            className={`relative flex h-[min(84vh,690px)] w-full max-w-[760px] flex-col overflow-hidden rounded-[22px] shadow-[0_28px_80px_rgba(2,6,23,0.28)] ring-1 ring-black/[0.08] transition-colors duration-200 dark:ring-white/[0.1] will-change-transform ${
              isWallpaperPage
                ? 'bg-white text-slate-900 dark:bg-[#14161a] dark:text-slate-100'
                : 'bg-[#f4f5f7] text-slate-900 dark:bg-[#14161a] dark:text-slate-100'
            }`}
          >
            {/* Sticky Collapsing Top Bar (Matches LimeStart Screenshots 3 & 4) */}
            <div
              className={`relative z-20 flex h-14 shrink-0 items-center justify-between px-4 sm:px-6 transition-colors duration-200 ${
                scrolled
                  ? isWallpaperPage
                    ? 'border-b border-black/[0.06] bg-white/88 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#14161a]/88'
                    : 'border-b border-black/[0.06] bg-[#f4f5f7]/88 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#14161a]/88'
                  : 'border-b border-transparent bg-transparent'
              }`}
            >
              {/* Subtle Quick-Switch Pills on Left */}
              <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
                {TAB_ORDER.map((tabId) => {
                  const meta = TAB_META[tabId];
                  const active = activeTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => onChangeTab(tabId)}
                      className={`relative rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="modal-nav-pill"
                          transition={SPRING_CRISP}
                          className="absolute inset-0 -z-10 rounded-lg bg-black/[0.06] dark:bg-white/[0.09]"
                        />
                      )}
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Centered Sticky Title — Fades in cleanly on scroll (Screenshot 4) */}
              <motion.span
                aria-hidden={!scrolled}
                animate={{ opacity: scrolled ? 1 : 0, y: scrolled ? 0 : 4 }}
                transition={{ duration: 0.18, ease: EASE_FLUID }}
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 hidden sm:block text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white"
              >
                {currentMeta.title}
              </motion.span>

              {/* Signature LimeStart Close Button with 3D Tilt Anticipation (Screenshot 5) */}
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={() => setIsHoveringClose(true)}
                onMouseLeave={() => setIsHoveringClose(false)}
                onFocus={() => setIsHoveringClose(true)}
                onBlur={() => setIsHoveringClose(false)}
                title="关闭"
                aria-label="关闭设置弹窗"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] text-slate-500 transition-colors duration-150 hover:bg-black/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.1] dark:hover:text-white cursor-pointer"
              >
                <X className="h-[19px] w-[19px] stroke-[1.75]" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div
              ref={scrollBodyRef}
              onScroll={(e) => {
                const top = e.currentTarget.scrollTop;
                setScrolled(top > 40);
              }}
              className="minimal-scroll flex-1 overflow-y-auto px-6 pb-9 pt-1 sm:px-9"
            >
              {/* Large Bold Title inside Scroll Area (Screenshots 2 & 3) */}
              <h2 className="mb-5 font-display text-[26px] sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white">
                {currentMeta.title}
              </h2>

              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={TRANSITION_FAST}
              >
                {/* ==================== PAGE 1: 常规设置 (Screenshot 2) ==================== */}
                {activeTab === 'general' && (
                  <div className="space-y-6">
                    {/* Soft-grey Setting Search Input */}
                    <div className="relative">
                      <input
                        type="text"
                        value={settingsSearch}
                        onChange={(e) => setSettingsSearch(e.target.value)}
                        placeholder="搜索设置"
                        className="h-10 w-full rounded-[11px] bg-black/[0.055] px-4 pr-9 text-[13px] text-slate-900 placeholder:text-slate-500 focus:bg-black/[0.075] focus:outline-none dark:bg-white/[0.08] dark:text-white dark:placeholder:text-slate-400 dark:focus:bg-white/[0.11]"
                      />
                      {settingsSearch && (
                        <button
                          type="button"
                          onClick={() => setSettingsSearch('')}
                          aria-label="清空搜索"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-black/10 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Section: 搜索 */}
                    {matchesQuery('搜索', '模糊', '背景', '聚焦', '历史', '记录', '清空', 'Tab', '引擎') && (
                      <div>
                        <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                          搜索
                        </h3>
                        <div className="space-y-2.5">
                          {matchesQuery('搜索', '模糊', '背景', '聚焦') && (
                            <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div>
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  聚焦搜索框时自动模糊背景
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  点击搜索栏时平滑虚化壁纸，提升输入专注感
                                </div>
                              </div>
                              <LimeSwitch
                                checked={state.blurOnSearchFocus}
                                ariaLabel="聚焦搜索框时自动模糊背景"
                                onToggle={() =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    blurOnSearchFocus: !prev.blurOnSearchFocus,
                                  }))
                                }
                              />
                            </div>
                          )}

                          {matchesQuery('搜索', '清空', '自动') && (
                            <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <span className="text-[14px] text-slate-900 dark:text-slate-100">
                                自动清空搜索栏
                              </span>
                              <LimeSwitch
                                checked={state.autoClearSearch}
                                ariaLabel="自动清空搜索栏"
                                onToggle={() =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    autoClearSearch: !prev.autoClearSearch,
                                  }))
                                }
                              />
                            </div>
                          )}

                          {matchesQuery('搜索', '历史', '记录') && (
                            <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div className="min-w-0">
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  搜索历史记录
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  聚焦空搜索栏时展示最近搜索，仅保存在本地
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-3">
                                {state.searchHistory.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateState((prev) => ({ ...prev, searchHistory: [] }));
                                      onNotify('已清空搜索历史');
                                    }}
                                    className="text-xs text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                  >
                                    清空 ({state.searchHistory.length})
                                  </button>
                                )}
                                <LimeSwitch
                                  checked={state.enableSearchHistory}
                                  ariaLabel="搜索历史记录"
                                  onToggle={() =>
                                    onUpdateState((prev) => ({
                                      ...prev,
                                      enableSearchHistory: !prev.enableSearchHistory,
                                    }))
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {matchesQuery('搜索', 'Tab', '切换', '引擎') && (
                            <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div>
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  搜索栏内按 Tab 切换搜索引擎
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  聚焦搜索框时按 Tab / Shift+Tab 顺次切换引擎
                                </div>
                              </div>
                              <LimeSwitch
                                checked={state.tabSwitchesEngine}
                                ariaLabel="搜索栏内按 Tab 切换搜索引擎"
                                onToggle={() =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    tabSwitchesEngine: !prev.tabSwitchesEngine,
                                  }))
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Section: 导航 */}
                    {(matchesQuery('导航', '捷径坞', '快捷', 'dock', '图标栏') ||
                      matchesQuery('导航', '默认视图', '纯净', '网格') ||
                      matchesQuery('导航', '列数', '每行', '捷径')) && (
                      <div>
                        <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                          导航
                        </h3>
                        <div className="space-y-2.5">
                          {matchesQuery('导航', '捷径坞', '快捷', 'dock', '图标栏', '编辑') && (
                            <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div>
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  捷径坞
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  已固定 {state.dockBookmarkIds.length} 个常驻图标，可自定义增删与排序
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenDockEditor();
                                  }}
                                  className="rounded-[9px] bg-[#eff0f3] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#e3e5ea] dark:bg-white/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.14] cursor-pointer whitespace-nowrap"
                                >
                                  编辑内容
                                </button>
                                <LimeSwitch
                                  checked={state.showFocusDock}
                                  ariaLabel="捷径坞"
                                  onToggle={() =>
                                    onUpdateState((prev) => ({
                                      ...prev,
                                      showFocusDock: !prev.showFocusDock,
                                    }))
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {matchesQuery('导航', '默认视图', '纯净', '网格') && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <span className="text-[14px] text-slate-900 dark:text-slate-100">
                                打开起始页时默认视图
                              </span>
                              <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                                {(
                                  [
                                    { id: 'focus', label: '纯净搜索' },
                                    { id: 'grid', label: '图标网格' },
                                  ] as { id: ViewMode; label: string }[]
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateState((prev) => ({ ...prev, defaultViewMode: opt.id }))
                                    }
                                    className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                      state.defaultViewMode === opt.id
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {matchesQuery('导航', '列数', '每行', '捷径') && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div>
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  每行显示捷径数量
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  宽屏桌面视图下的快捷网址网格密度
                                </div>
                              </div>
                              <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                                {([4, 5, 6] as const).map((cols) => (
                                  <button
                                    key={cols}
                                    type="button"
                                    onClick={() =>
                                      onUpdateState((prev) => ({ ...prev, gridColumns: cols }))
                                    }
                                    className={`rounded-lg px-3 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                                      state.gridColumns === cols
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                  >
                                    {cols} 列
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Section: 时钟与桌面元素 */}
                    {matchesQuery(
                      '时钟',
                      '时间',
                      '字体',
                      '加粗',
                      '粗细',
                      'mc',
                      'minecraft',
                      '像素',
                      '24',
                      '秒数',
                      '日期',
                      '天气',
                      '一言',
                      '纯净'
                    ) && (
                      <div>
                        <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                          时钟与纯净页面
                        </h3>
                        <div className="space-y-2.5">
                          {/* Clock Font Style Visual Selector */}
                          {matchesQuery(
                            '时钟',
                            '时间',
                            '字体',
                            '风格',
                            'mc',
                            'minecraft',
                            '像素',
                            '圆体',
                            '衬线',
                            '等宽'
                          ) && (
                            <div className="rounded-[14px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div className="mb-3 flex items-center justify-between gap-2">
                                <div>
                                  <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                    时间字体风格
                                  </div>
                                  <div className="mt-0.5 text-xs text-slate-400">
                                    支持 MC 像素、圆润、衬线、等宽等风格（右键时钟也可快速切换）
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {CLOCK_FONT_OPTIONS.map((opt) => {
                                  const active = state.clock.fontFamily === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() =>
                                        onUpdateState((prev) => ({
                                          ...prev,
                                          clock: { ...prev.clock, fontFamily: opt.id },
                                        }))
                                      }
                                      className={`flex flex-col items-center justify-between rounded-[12px] px-3 py-3 text-center transition-all cursor-pointer ${
                                        active
                                          ? 'bg-[#6bc219]/12 ring-2 ring-[#6bc219] dark:bg-lime-400/12 dark:ring-lime-400'
                                          : 'bg-[#f4f5f7] hover:bg-[#ecedf1] dark:bg-slate-800/80 dark:hover:bg-slate-800'
                                      }`}
                                    >
                                      <div className="flex h-9 items-center justify-center text-slate-900 dark:text-white">
                                        <ClockTimeDisplay
                                          hours="08"
                                          minutes="23"
                                          fontFamily={opt.id}
                                          fontWeight={state.clock.fontWeight}
                                          compact
                                          tone="auto"
                                        />
                                      </div>
                                      <div className="mt-1.5 flex items-center gap-1">
                                        <span
                                          className={`text-xs font-medium ${
                                            active
                                              ? 'text-[#4d930e] dark:text-lime-300'
                                              : 'text-slate-800 dark:text-slate-200'
                                          }`}
                                        >
                                          {opt.label}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-slate-400">
                                        {opt.subtitle}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Clock Font Weight Selector */}
                          {matchesQuery('时钟', '时间', '字体', '加粗', '粗细', '纤细') && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <div>
                                <div className="text-[14px] text-slate-900 dark:text-slate-100">
                                  时间字体粗细
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  支持纤细、标准、适中与加粗显示（含 MC 像素加粗）
                                </div>
                              </div>
                              <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                                {CLOCK_WEIGHT_OPTIONS.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateState((prev) => ({
                                        ...prev,
                                        clock: { ...prev.clock, fontWeight: opt.id },
                                      }))
                                    }
                                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                      state.clock.fontWeight === opt.id
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {(
                            [
                              {
                                label: '24 小时制时钟',
                                keywords: ['时钟', '24', '时间'],
                                checked: state.clock.use24Hour,
                                toggle: () =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    clock: { ...prev.clock, use24Hour: !prev.clock.use24Hour },
                                  })),
                              },
                              {
                                label: '时钟显示秒数',
                                keywords: ['时钟', '秒数'],
                                checked: state.clock.showSeconds,
                                toggle: () =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    clock: { ...prev.clock, showSeconds: !prev.clock.showSeconds },
                                  })),
                              },
                              {
                                label: '时钟下方显示日期与星期',
                                keywords: ['时钟', '日期', '星期'],
                                checked: state.clock.showDate,
                                toggle: () =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    clock: { ...prev.clock, showDate: !prev.clock.showDate },
                                  })),
                              },
                              {
                                label: '左上角显示实时天气',
                                keywords: ['天气', '温度', '纯净'],
                                checked: state.showFocusWeather,
                                toggle: () =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    showFocusWeather: !prev.showFocusWeather,
                                  })),
                              },
                              {
                                label: '底部显示每日一言',
                                keywords: ['一言', '句子', '纯净'],
                                checked: state.showFocusQuote,
                                toggle: () =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    showFocusQuote: !prev.showFocusQuote,
                                  })),
                              },
                            ] as const
                          )
                            .filter((row) => matchesQuery(...row.keywords, row.label))
                            .map((row) => (
                              <div
                                key={row.label}
                                className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]"
                              >
                                <span className="text-[14px] text-slate-900 dark:text-slate-100">
                                  {row.label}
                                </span>
                                <LimeSwitch
                                  checked={row.checked}
                                  ariaLabel={row.label}
                                  onToggle={row.toggle}
                                />
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Section: 氛围与外观 */}
                    {matchesQuery('氛围', '特效', '下雪', '灯笼', '樱花', '外观', '主题', '深色', '浅色') && (
                      <div>
                        <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                          氛围与外观
                        </h3>
                        <div className="space-y-2.5">
                          {matchesQuery('氛围', '特效', '下雪', '灯笼', '樱花') && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <span className="text-[14px] text-slate-900 dark:text-slate-100">
                                页面氛围特效
                              </span>
                              <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                                {(
                                  [
                                    { id: 'none', label: '关闭' },
                                    { id: 'snow', label: '下雪' },
                                    { id: 'lantern', label: '灯笼' },
                                    { id: 'sakura', label: '樱花' },
                                  ] as { id: AmbientEffect; label: string }[]
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateState((prev) => ({
                                        ...prev,
                                        ambientEffect:
                                          opt.id !== 'none' && prev.ambientEffect === opt.id
                                            ? 'none'
                                            : opt.id,
                                      }))
                                    }
                                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                      state.ambientEffect === opt.id
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {matchesQuery('外观', '主题', '深色', '浅色') && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                              <span className="text-[14px] text-slate-900 dark:text-slate-100">
                                弹窗与面板外观
                              </span>
                              <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                                {(
                                  [
                                    { id: 'light', label: '浅色', Icon: Sun },
                                    { id: 'dark', label: '深色', Icon: Moon },
                                  ] as { id: DrawerTheme; label: string; Icon: typeof Sun }[]
                                ).map(({ id, label, Icon }) => (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateState((prev) => ({ ...prev, drawerTheme: id }))
                                    }
                                    className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                      state.drawerTheme === id
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span>{label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== PAGE 2: 壁纸偏好 (Screenshots 3 & 4) ==================== */}
                {activeTab === 'wallpaper' && (
                  <div className="space-y-7">
                    {/* Custom Wallpaper Hero Block (Matches Screenshot 3) */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        自定义
                      </h3>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                        <div className="relative flex h-[86px] w-[132px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-[#f2f3f5] dark:bg-white/[0.06]">
                          {customPreviewSrc ? (
                            <img
                              src={customPreviewSrc}
                              alt="自定义壁纸预览"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
                            将您喜爱的图片设为壁纸。
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            支持上传本地高清图片或填入在线链接，自动压缩保存至本地浏览器。
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <input
                              ref={wallpaperInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handleUploadWallpaper(e)}
                              className="hidden"
                            />
                            <button
                              type="button"
                              disabled={uploadingImage}
                              onClick={() => wallpaperInputRef.current?.click()}
                              className="flex items-center gap-1.5 rounded-[10px] bg-[#f0f1f4] px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-[#e5e7ec] dark:bg-white/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.14] cursor-pointer disabled:opacity-60"
                            >
                              <FolderOpen className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                              <span>{uploadingImage ? '正在处理图片…' : '本地图片'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowUrlForm((prev) => !prev)}
                              className={`flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                                showUrlForm
                                  ? 'bg-slate-900 text-white dark:bg-lime-400 dark:text-slate-950'
                                  : 'bg-[#f0f1f4] text-slate-700 hover:bg-[#e5e7ec] dark:bg-white/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.14]'
                              }`}
                            >
                              <LinkIcon className="h-3.5 w-3.5" />
                              <span>在线图片链接</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {showUrlForm && (
                          <motion.form
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={TRANSITION_FAST}
                            onSubmit={handleApplyWallpaperUrl}
                            className="mt-3.5 overflow-hidden"
                          >
                            <div className="flex gap-2 pt-1">
                              <input
                                type="url"
                                value={urlInput}
                                onChange={(e) => {
                                  setUrlInput(e.target.value);
                                  setUrlError('');
                                }}
                                placeholder="https://example.com/wallpaper.jpg"
                                className="h-9 flex-1 rounded-[10px] bg-[#f2f3f5] px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-[#ebedf0] focus:outline-none dark:bg-white/[0.08] dark:text-white"
                              />
                              <button
                                type="submit"
                                disabled={urlValidating}
                                className="h-9 shrink-0 rounded-[10px] bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-lime-400 dark:text-slate-950 dark:hover:bg-lime-300 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                {urlValidating ? '校验中…' : '应用壁纸'}
                              </button>
                            </div>
                            {urlError && (
                              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                                {urlError}
                              </p>
                            )}
                          </motion.form>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Curated Built-in Wallpapers Grid (Matches Screenshot 3 & 4) */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        默认
                      </h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                        {WALLPAPER_PRESETS.map((preset) => {
                          const selected =
                            state.wallpaper.type === 'preset' &&
                            state.wallpaper.value === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              title={`${preset.name} · ${preset.subtitle}`}
                              onClick={() =>
                                onUpdateWallpaper({ type: 'preset', value: preset.id })
                              }
                              className="group relative aspect-[16/10] w-full overflow-hidden rounded-[12px] text-left transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
                              style={{ background: preset.fallbackGradient }}
                            >
                              <img
                                src={preset.src}
                                alt={preset.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                              <span className="pointer-events-none absolute bottom-1.5 left-2 text-[11px] font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                {preset.name}
                              </span>
                              {selected && (
                                <span className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#3b82f6] shadow-md">
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ambient Atmosphere Effects ("动态氛围", Inspired by Screenshot 4) */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        动态氛围
                      </h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {ambientOptions.map((item) => {
                          const active = state.ambientEffect === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                onUpdateState((prev) => ({
                                  ...prev,
                                  ambientEffect:
                                    item.id !== 'none' && prev.ambientEffect === item.id
                                      ? 'none'
                                      : item.id,
                                }))
                              }
                              className="group relative flex h-[78px] flex-col justify-between overflow-hidden rounded-[12px] p-3 text-left transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
                              style={{ background: item.bg }}
                            >
                              <div
                                className={
                                  item.id === 'none' ? 'text-slate-600' : 'text-white/90'
                                }
                              >
                                {item.id === 'none' && <CircleOff className="h-4 w-4" />}
                                {item.id === 'snow' && <Snowflake className="h-4 w-4" />}
                                {item.id === 'sakura' && <Flower2 className="h-4 w-4" />}
                                {item.id === 'lantern' && (
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  >
                                    <path d="M12 2v3" />
                                    <path d="M9 5h6" />
                                    <ellipse cx="12" cy="11.5" rx="6" ry="5.5" />
                                    <path d="M12 6c-2 1.8-2 9.2 0 11" />
                                    <path d="M12 6c2 1.8 2 9.2 0 11" />
                                    <path d="M9.5 17h5" />
                                    <path d="M12 17v4.5" />
                                  </svg>
                                )}
                              </div>
                              <div>
                                <div
                                  className={`text-xs font-semibold leading-tight ${
                                    item.id === 'none' ? 'text-slate-800' : 'text-white'
                                  }`}
                                >
                                  {item.label}
                                </div>
                                <div
                                  className={`mt-0.5 text-[10px] ${
                                    item.id === 'none' ? 'text-slate-500' : 'text-white/75'
                                  }`}
                                >
                                  {item.subtitle}
                                </div>
                              </div>
                              {active && (
                                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#3b82f6] shadow-md">
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Solid / Gradient Presets */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        纯色与柔和渐变
                      </h3>
                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                        {GRADIENT_PRESETS.map((grad) => {
                          const selected =
                            state.wallpaper.type === 'gradient' &&
                            state.wallpaper.value === grad.id;
                          return (
                            <button
                              key={grad.id}
                              type="button"
                              onClick={() =>
                                onUpdateWallpaper({ type: 'gradient', value: grad.id })
                              }
                              className="relative h-14 overflow-hidden rounded-[12px] text-left transition-transform duration-200 hover:scale-[1.03] cursor-pointer"
                              style={{ background: grad.css }}
                            >
                              <span className="absolute bottom-1.5 left-2 text-[11px] font-medium text-white/90">
                                {grad.name}
                              </span>
                              {selected && (
                                <span className="absolute right-1.5 top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-[#3b82f6] shadow">
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Blur, Dim & Vignette */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                        模糊与遮罩调节
                      </h3>
                      <div className="space-y-4 rounded-[14px] bg-[#f5f6f8] p-4.5 dark:bg-[#1e2128]">
                        <div>
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="text-slate-700 dark:text-slate-300">背景模糊度</span>
                            <span className="font-mono-num text-slate-500 dark:text-slate-400">
                              {state.wallpaper.blur} px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={1}
                            value={state.wallpaper.blur}
                            onChange={(e) =>
                              onUpdateWallpaper({ blur: Number(e.target.value) })
                            }
                            className="lime-slider w-full cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="text-slate-700 dark:text-slate-300">
                              遮罩暗度（提升文字清晰度）
                            </span>
                            <span className="font-mono-num text-slate-500 dark:text-slate-400">
                              {state.wallpaper.dim}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={75}
                            step={1}
                            value={state.wallpaper.dim}
                            onChange={(e) =>
                              onUpdateWallpaper({ dim: Number(e.target.value) })
                            }
                            className="lime-slider w-full cursor-pointer"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[13px] text-slate-700 dark:text-slate-300">
                            四周柔和暗角保护
                          </span>
                          <LimeSwitch
                            checked={state.wallpaper.vignette}
                            ariaLabel="四周柔和暗角保护"
                            onToggle={() =>
                              onUpdateWallpaper({ vignette: !state.wallpaper.vignette })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== PAGE 3: 搜索引擎偏好 ==================== */}
                {activeTab === 'engines' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        已配置搜索引擎（点击设为默认）
                      </h3>
                      <div className="space-y-2">
                        {state.engines.map((engine, idx) => {
                          const selected = engine.id === state.activeEngineId;
                          return (
                            <div
                              key={engine.id}
                              className="flex items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateState((prev) => ({
                                    ...prev,
                                    activeEngineId: engine.id,
                                  }))
                                }
                                className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                              >
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                    selected
                                      ? 'bg-[#6bc219]/15 text-[#4d930e] dark:bg-lime-400/15 dark:text-lime-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                  }`}
                                >
                                  <SearchEngineIcon
                                    engineId={engine.id}
                                    shortLabel={engine.shortLabel}
                                    className="h-4 w-4"
                                  />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[14px] font-medium text-slate-900 dark:text-slate-100">
                                      {engine.name}
                                    </span>
                                    {selected && (
                                      <span className="text-[11px] font-medium text-[#549f12] dark:text-lime-400">
                                        默认
                                      </span>
                                    )}
                                    {idx < 9 && (
                                      <span className="ml-auto font-mono-num text-xs text-slate-400">
                                        Alt+{idx + 1}
                                      </span>
                                    )}
                                  </div>
                                  <div className="truncate text-[11px] text-slate-400">
                                    {engine.urlTemplate}
                                  </div>
                                </div>
                              </button>

                              {engine.isCustom && state.engines.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEngine(engine.id)}
                                  aria-label={`删除 ${engine.name}`}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        添加自定义搜索引擎
                      </h3>
                      <form
                        onSubmit={handleAddEngine}
                        className="space-y-3 rounded-[14px] bg-white p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                              引擎名称
                            </label>
                            <input
                              type="text"
                              value={engineName}
                              onChange={(e) => {
                                setEngineName(e.target.value);
                                setEngineError('');
                              }}
                              placeholder="例如：小红书"
                              className="h-9 w-full rounded-[10px] bg-[#f2f3f5] px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-[#ebedf0] focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                              搜索链接模板（{'{q}'} 代表关键词）
                            </label>
                            <input
                              type="text"
                              value={engineTemplate}
                              onChange={(e) => {
                                setEngineTemplate(e.target.value);
                                setEngineError('');
                              }}
                              placeholder="https://example.com/search?q={q}"
                              className="h-9 w-full rounded-[10px] bg-[#f2f3f5] px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-[#ebedf0] focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>
                        </div>
                        {engineError && (
                          <p className="text-xs text-red-600 dark:text-red-400">{engineError}</p>
                        )}
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="flex items-center gap-1.5 rounded-[10px] bg-[#6bc219] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#5eb014] dark:bg-lime-400 dark:text-slate-950 dark:hover:bg-lime-300 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>添加引擎</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* ==================== PAGE 4: 桌面组件 ==================== */}
                {activeTab === 'widgets' && (
                  <div className="space-y-6">
                    {/* Widget Layout & Drag Settings */}
                    <div>
                      <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        位置与排版设置
                      </h3>
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                          <div>
                            <div className="text-[14px] text-slate-900 dark:text-slate-100">
                              组件布局模式
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              智能网格支持拖拽换序与宽卡；自由摆放支持在桌面任意拖动定位
                            </div>
                          </div>
                          <div className="flex items-center gap-1 rounded-[10px] bg-[#eff0f3] p-1 dark:bg-slate-800">
                            {(
                              [
                                { id: 'grid', label: '智能网格', Icon: LayoutGrid },
                                { id: 'free', label: '自由摆放', Icon: Move },
                              ] as { id: WidgetLayoutMode; label: string; Icon: typeof LayoutGrid }[]
                            ).map(({ id, label, Icon }) => (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  onUpdateState((prev) => ({ ...prev, widgetLayoutMode: id }));
                                  onNotify(
                                    id === 'free'
                                      ? '已切换为自由摆放模式，可在桌面任意拖动小组件'
                                      : '已切换为智能网格排版'
                                  );
                                }}
                                className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                  state.widgetLayoutMode === id
                                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{label}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                          <div>
                            <div className="text-[14px] text-slate-900 dark:text-slate-100">
                              允许直接拖拽移动小组件
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              关闭后将锁定小组件位置，避免日常操作时误拖动
                            </div>
                          </div>
                          <LimeSwitch
                            checked={state.widgetDragEnabled}
                            ariaLabel="允许直接拖拽移动小组件"
                            onToggle={() =>
                              onUpdateState((prev) => ({
                                ...prev,
                                widgetDragEnabled: !prev.widgetDragEnabled,
                              }))
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-[14px] bg-white px-4.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                          <div>
                            <div className="text-[14px] text-slate-900 dark:text-slate-100">
                              恢复默认组件顺序与坐标
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              将所有小组件的排序、宽度与自由坐标还原为初始布局
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={onResetWidgetLayout}
                            className="flex shrink-0 items-center gap-1.5 rounded-[10px] bg-[#f0f1f4] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#e5e7ec] dark:bg-white/[0.08] dark:text-slate-200 dark:hover:bg-white/[0.14] cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>重置位置</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Individual Widget Order, Span, Coordinates & Visibility */}
                    <div>
                      <div className="mb-2.5 flex items-center justify-between px-1">
                        <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                          各小组件位置与开关
                        </h3>
                        <span className="text-xs text-slate-400">
                          支持拖拽左侧手柄排序
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {state.widgets.map((widget, index) => {
                          const defaultPos =
                            DEFAULT_WIDGETS.find((w) => w.id === widget.id)?.position ?? {
                              x: 0,
                              y: 0,
                            };
                          const pos = widget.position ?? defaultPos;
                          const isDouble = widget.colSpan === 2;
                          const isDragOver =
                            dragOverWidgetId === widget.id && draggingWidgetId !== widget.id;

                          return (
                            <motion.div
                              key={widget.id}
                              layout="position"
                              transition={SPRING_CRISP}
                              draggable={armedWidgetDragId === widget.id}
                              onDragStart={(e) => {
                                const de = e as unknown as DragEvent<HTMLDivElement>;
                                setDraggingWidgetId(widget.id);
                                de.dataTransfer.effectAllowed = 'move';
                                de.dataTransfer.setData('text/plain', widget.id);
                              }}
                              onDragOver={(e) => {
                                const de = e as unknown as DragEvent<HTMLDivElement>;
                                if (!draggingWidgetId || draggingWidgetId === widget.id) return;
                                de.preventDefault();
                                setDragOverWidgetId(widget.id);
                              }}
                              onDragLeave={() => {
                                if (dragOverWidgetId === widget.id) setDragOverWidgetId(null);
                              }}
                              onDrop={(e) => {
                                const de = e as unknown as DragEvent<HTMLDivElement>;
                                de.preventDefault();
                                const sourceId = (draggingWidgetId ??
                                  de.dataTransfer.getData('text/plain')) as WidgetType;
                                if (sourceId && sourceId !== widget.id) {
                                  onReorderWidget(sourceId, widget.id);
                                }
                                setArmedWidgetDragId(null);
                                setDraggingWidgetId(null);
                                setDragOverWidgetId(null);
                              }}
                              onDragEnd={() => {
                                setArmedWidgetDragId(null);
                                setDraggingWidgetId(null);
                                setDragOverWidgetId(null);
                              }}
                              className={`rounded-[14px] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all dark:bg-[#1e2128] ${
                                draggingWidgetId === widget.id ? 'opacity-50' : ''
                              } ${
                                isDragOver ? 'ring-2 ring-[#6bc219] dark:ring-lime-400' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    onMouseDown={() => setArmedWidgetDragId(widget.id)}
                                    onMouseUp={() => setArmedWidgetDragId(null)}
                                    onMouseLeave={() => {
                                      if (!draggingWidgetId) setArmedWidgetDragId(null);
                                    }}
                                    title="按住拖拽调整展示顺序"
                                    className="flex h-7 w-5 shrink-0 cursor-grab active:cursor-grabbing items-center justify-center text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-300"
                                  >
                                    <GripVertical className="h-4 w-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[14px] font-medium text-slate-900 dark:text-slate-100">
                                        {widget.title}
                                      </span>
                                      <span className="font-mono-num text-[11px] text-slate-400">
                                        #{index + 1}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 truncate text-xs text-slate-400">
                                      {widget.description}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onToggleWidgetSpan(widget.id)}
                                    title={isDouble ? '切换为标准 1 列宽度' : '切换为 2 列宽卡片'}
                                    className={`rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                                      isDouble
                                        ? 'bg-[#6bc219]/15 text-[#4d930e] dark:bg-lime-400/15 dark:text-lime-300'
                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                  >
                                    {isDouble ? '2× 宽' : '1× 标准'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={index === 0}
                                    onClick={() => onMoveWidget(widget.id, -1)}
                                    aria-label={`上移 ${widget.title}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={index === state.widgets.length - 1}
                                    onClick={() => onMoveWidget(widget.id, 1)}
                                    aria-label={`下移 ${widget.title}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="h-4 w-4" />
                                  </button>
                                  <div className="ml-1">
                                    <LimeSwitch
                                      checked={widget.enabled}
                                      ariaLabel={`启用 ${widget.title}`}
                                      onToggle={() =>
                                        onUpdateState((prev) => ({
                                          ...prev,
                                          widgets: prev.widgets.map((item) =>
                                            item.id === widget.id
                                              ? { ...item, enabled: !item.enabled }
                                              : item
                                          ),
                                        }))
                                      }
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Precise X / Y Position Controls in Free Canvas Mode */}
                              {state.widgetLayoutMode === 'free' && widget.enabled && (
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 pl-7 dark:border-white/[0.06]">
                                  <div className="flex items-center gap-3">
                                    <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                      <span>X</span>
                                      <input
                                        type="number"
                                        min={0}
                                        max={1200}
                                        step={12}
                                        value={pos.x}
                                        onChange={(e) => {
                                          const nextX = Math.max(
                                            0,
                                            Math.min(1200, Number(e.target.value) || 0)
                                          );
                                          onUpdateWidgetPosition(widget.id, {
                                            x: nextX,
                                            y: pos.y,
                                          });
                                        }}
                                        className="font-mono-num h-7 w-18 rounded-lg bg-[#f2f3f5] px-2 text-xs text-slate-900 focus:bg-[#e8eaef] focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                                      />
                                      <span className="text-[11px] text-slate-400">px</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                      <span>Y</span>
                                      <input
                                        type="number"
                                        min={0}
                                        max={1600}
                                        step={12}
                                        value={pos.y}
                                        onChange={(e) => {
                                          const nextY = Math.max(
                                            0,
                                            Math.min(1600, Number(e.target.value) || 0)
                                          );
                                          onUpdateWidgetPosition(widget.id, {
                                            x: pos.x,
                                            y: nextY,
                                          });
                                        }}
                                        className="font-mono-num h-7 w-18 rounded-lg bg-[#f2f3f5] px-2 text-xs text-slate-900 focus:bg-[#e8eaef] focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                                      />
                                      <span className="text-[11px] text-slate-400">px</span>
                                    </label>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => onUpdateWidgetPosition(widget.id, defaultPos)}
                                    className="rounded-lg px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                  >
                                    归位
                                  </button>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== PAGE 5: 备份与快捷键 ==================== */}
                {activeTab === 'data' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        配置备份与迁移（JSON）
                      </h3>
                      <div className="rounded-[14px] bg-white p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          所有书签分组、壁纸参数、氛围特效、桌面组件顺序、待办与便签均保存在本地浏览器中，可随时一键导出或导入恢复。
                        </p>
                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              exportStateAsJson(state);
                              onNotify('已导出 JSON 备份文件');
                            }}
                            className="flex items-center justify-center gap-1.5 rounded-[11px] bg-[#f0f1f4] py-2.5 text-xs font-medium text-slate-800 transition-colors hover:bg-[#e4e6ec] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>导出 JSON 配置</span>
                          </button>

                          <input
                            ref={jsonInputRef}
                            type="file"
                            accept="application/json,.json"
                            onChange={handleImportJsonFile}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => jsonInputRef.current?.click()}
                            className="flex items-center justify-center gap-1.5 rounded-[11px] bg-[#f0f1f4] py-2.5 text-xs font-medium text-slate-800 transition-colors hover:bg-[#e4e6ec] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>导入恢复配置</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2.5 px-1 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                        键盘快捷键
                      </h3>
                      <div className="divide-y divide-slate-100 rounded-[14px] bg-white px-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:divide-slate-800 dark:bg-[#1e2128]">
                        {[
                          { label: '切换纯净搜索与图标网格', key: 'Tab / 双击空白' },
                          { label: '快速聚焦全能搜索框', key: '/' },
                          { label: '搜索栏内顺次切换搜索引擎', key: 'Tab' },
                          { label: '快速切换第 1~9 个搜索引擎', key: 'Alt+1~9' },
                          { label: '捷径快捷菜单（复制/编辑/删除）', key: '右键图标' },
                          { label: '关闭弹窗或返回纯净模式', key: 'Esc' },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between py-3 text-[13px] text-slate-700 dark:text-slate-300"
                          >
                            <span>{item.label}</span>
                            <kbd className="rounded-md bg-[#eff0f3] px-2.5 py-0.5 font-mono-num text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {item.key}
                            </kbd>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      {!confirmReset ? (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-[14px] bg-white py-3 text-xs font-medium text-red-600 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-red-50 dark:bg-[#1e2128] dark:text-red-400 dark:hover:bg-red-950/35 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>恢复初始默认配置</span>
                        </button>
                      ) : (
                        <div className="rounded-[14px] border border-red-200 bg-red-50/90 p-4 dark:border-red-900/60 dark:bg-red-950/35">
                          <p className="text-xs text-red-700 dark:text-red-300">
                            确定要清空所有自定义书签、壁纸与组件设置并恢复初始默认吗？
                          </p>
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmReset(false)}
                              className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              取消
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onResetDefaults();
                                setConfirmReset(false);
                                onClose();
                              }}
                              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                            >
                              确认恢复
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
