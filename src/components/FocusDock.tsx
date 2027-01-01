import { Check, Pencil, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DragEvent, MouseEvent, useEffect, useRef, useState } from 'react';
import { BookmarkItem } from '../types/startpage';
import { EASE_FLUID, SPRING_CRISP, TRANSITION_FAST } from '../utils/motion';
import { BookmarkIconGlyph } from './BookmarkIconGlyph';
import { GradientIconSvg } from './GradientIcons';

interface FocusDockProps {
  bookmarks: BookmarkItem[];
  showShuffle: boolean;
  showWallpaper: boolean;
  isSearchFocused: boolean;
  isGridActive: boolean;
  onToggleGrid: () => void;
  onShuffleWallpaper: () => void;
  onOpenWallpaper: () => void;
  onEditBookmark: (bookmark: BookmarkItem) => void;
  onAddDockBookmark: () => void;
  onRemoveFromDock: (bookmarkId: string) => void;
  onReorderDock: (sourceId: string, targetId: string) => void;
  onToggleTool: (tool: 'shuffle' | 'wallpaper') => void;
  onOpenDockManager: () => void;
}

interface DockContextMenuState {
  x: number;
  y: number;
  bookmark: BookmarkItem | null;
}

/**
 * Persistent LimeStart floating squircle dock anchored peacefully at bottom
 * across both Focus Mode and Grid Mode. Supports right-click menu, inline
 * drag-and-drop editing, and full dock manager modal.
 */
export function FocusDock({
  bookmarks,
  showShuffle,
  showWallpaper,
  isSearchFocused,
  isGridActive,
  onToggleGrid,
  onShuffleWallpaper,
  onOpenWallpaper,
  onEditBookmark,
  onAddDockBookmark,
  onRemoveFromDock,
  onReorderDock,
  onToggleTool,
  onOpenDockManager,
}: FocusDockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<DockContextMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close context menu on outside click or Escape
  useEffect(() => {
    if (!contextMenu) return;
    const handleOutside = (event: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setContextMenu(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setContextMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [contextMenu]);

  // Exit inline edit mode on Escape
  useEffect(() => {
    if (!isEditMode) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsEditMode(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isEditMode]);

  const getWaveMotion = (idx: number) => {
    if (isEditMode || hoveredIdx === null) return { y: 0, scale: 1 };
    const dist = Math.abs(idx - hoveredIdx);
    if (dist === 0) return { y: -5, scale: 1.1 };
    if (dist === 1) return { y: -2, scale: 1.04 };
    return { y: 0, scale: 1 };
  };

  const renderTooltip = (idx: number, label: string) => (
    <AnimatePresence>
      {hoveredIdx === idx && !contextMenu && (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 2 }}
          transition={{ duration: 0.14, ease: EASE_FLUID }}
          className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-950/84 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg ring-1 ring-white/10 backdrop-blur-md"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  );

  const openContextMenu = (event: MouseEvent, bookmark: BookmarkItem | null) => {
    event.preventDefault();
    event.stopPropagation();
    setHoveredIdx(null);
    const menuWidth = 188;
    const menuHeight = bookmark ? 196 : 124;
    const x = Math.min(window.innerWidth - menuWidth - 12, Math.max(12, event.clientX));
    const y = Math.max(12, event.clientY - menuHeight - 8);
    setContextMenu({ x, y, bookmark });
  };

  const addTileIdx = bookmarks.length + 1;
  const shuffleIdx = bookmarks.length + 2;
  const wallpaperIdx = bookmarks.length + 3;

  return (
    <div className="relative flex max-w-full flex-col items-center">
      {/* Floating Inline Edit Toolbar (only visible when editing the dock) */}
      <AnimatePresence>
        {isEditMode && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={TRANSITION_FAST}
            className="glass-popover mb-2.5 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/18 bg-slate-950/72 px-3 py-1.5 text-xs text-white shadow-xl"
          >
            <span className="hidden sm:inline pr-1 text-[11px] text-white/75">
              拖拽排序 · 点击图标编辑
            </span>
            <button
              type="button"
              onClick={onAddDockBookmark}
              disabled={bookmarks.length >= 12}
              className="flex items-center gap-1 rounded-lg bg-white/14 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/24 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>添加网址</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditMode(false);
                onOpenDockManager();
              }}
              className="flex items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/22 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>管理捷径坞</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className="flex items-center gap-1 rounded-lg bg-[#6bc219] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#5eb014] cursor-pointer whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              <span>完成</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Dock Bar + Subtle Hover Edit Handle */}
      <div className="group/dock relative flex max-w-full items-center">
        <motion.nav
          aria-label="快捷入口栏"
          onMouseLeave={() => setHoveredIdx(null)}
          onContextMenu={(e) => openContextMenu(e, null)}
          animate={{
            opacity: !isEditMode && isSearchFocused && !isGridActive ? 0.55 : 1,
            y: !isEditMode && isSearchFocused && !isGridActive ? 3 : 0,
          }}
          whileHover={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: EASE_FLUID }}
          className={`glass-dock flex max-w-full items-center gap-2.5 overflow-x-auto sm:overflow-visible rounded-[22px] px-3 py-2.5 transition-shadow ${
            isEditMode ? 'ring-1 ring-[#84e12a]/70 shadow-[0_14px_38px_rgba(2,6,23,0.42)]' : ''
          }`}
        >
          {/* Index 0: LimeStart 3x3 Gradient Grid Mode Toggle */}
          <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(0)}>
            {renderTooltip(0, isGridActive ? '返回搜索视图 (Esc)' : '展开全部网址与组件 (Tab)')}
            <motion.button
              type="button"
              onClick={onToggleGrid}
              animate={getWaveMotion(0)}
              whileTap={{ scale: 0.95 }}
              transition={TRANSITION_FAST}
              aria-label={isGridActive ? '返回搜索视图' : '展开全部网址与组件'}
              className="block rounded-[13px] drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
            >
              <span
                className={`squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] transition-colors duration-200 ${
                  isGridActive ? 'bg-indigo-500' : 'bg-[#eeeeef]/96'
                }`}
              >
                <GradientIconSvg
                  iconKey="appgrid"
                  gradient={isGridActive ? ['#ffffff', '#e0e7ff'] : ['#5ea8fc', '#9078f6']}
                  className="h-[22px] w-[22px]"
                />
              </span>
            </motion.button>
          </div>

          {/* Indices 1..N: Customizable Pinned Squircle Tiles */}
          <div className="flex items-center gap-2.5">
            {bookmarks.map((bm, idx) => {
              const itemIdx = idx + 1;
              const isDragging = draggingId === bm.id;
              const isDragOver = dragOverId === bm.id && draggingId !== bm.id;

              return (
                <motion.div
                  key={bm.id}
                  layout="position"
                  transition={SPRING_CRISP}
                  draggable={isEditMode}
                  onDragStart={(e) => {
                    if (!isEditMode) return;
                    const de = e as unknown as DragEvent<HTMLDivElement>;
                    setDraggingId(bm.id);
                    de.dataTransfer.effectAllowed = 'move';
                    de.dataTransfer.setData('text/plain', bm.id);
                  }}
                  onDragOver={(e) => {
                    if (!isEditMode || !draggingId || draggingId === bm.id) return;
                    const de = e as unknown as DragEvent<HTMLDivElement>;
                    de.preventDefault();
                    setDragOverId(bm.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === bm.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    if (!isEditMode) return;
                    const de = e as unknown as DragEvent<HTMLDivElement>;
                    de.preventDefault();
                    const sourceId = draggingId ?? de.dataTransfer.getData('text/plain');
                    if (sourceId && sourceId !== bm.id) {
                      onReorderDock(sourceId, bm.id);
                    }
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onContextMenu={(e) => openContextMenu(e, bm)}
                  onMouseEnter={() => setHoveredIdx(itemIdx)}
                  className={`relative shrink-0 rounded-[13px] transition-all ${
                    isDragging ? 'opacity-40 scale-95' : ''
                  } ${isDragOver ? 'ring-2 ring-[#84e12a] ring-offset-2 ring-offset-transparent' : ''}`}
                >
                  {renderTooltip(itemIdx, isEditMode ? `点击编辑「${bm.title}」` : bm.title)}

                  {isEditMode ? (
                    <button
                      type="button"
                      onClick={() => onEditBookmark(bm)}
                      aria-label={`编辑 ${bm.title}`}
                      className="block rounded-[13px] ring-1 ring-white/45 transition-transform hover:scale-105 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300"
                    >
                      <BookmarkIconGlyph bookmark={bm} size="md" />
                    </button>
                  ) : (
                    <motion.a
                      href={bm.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={bm.title}
                      animate={getWaveMotion(itemIdx)}
                      whileTap={{ scale: 0.95 }}
                      transition={TRANSITION_FAST}
                      className="block rounded-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
                    >
                      <BookmarkIconGlyph bookmark={bm} size="md" />
                    </motion.a>
                  )}

                  {/* Quick Remove Badge in Edit Mode */}
                  {isEditMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveFromDock(bm.id);
                      }}
                      title={`从捷径坞移除 ${bm.title}`}
                      aria-label={`从捷径坞移除 ${bm.title}`}
                      className="absolute -right-1.5 -top-1.5 z-20 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-slate-900/90 text-white shadow-md ring-1 ring-white/35 transition-colors hover:bg-red-500 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5 stroke-[2.5]" />
                    </button>
                  )}
                </motion.div>
              );
            })}

            {/* Inline "+" Tile in Edit Mode */}
            {isEditMode && bookmarks.length < 12 && (
              <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(addTileIdx)}>
                {renderTooltip(addTileIdx, '添加或挑选快捷网址')}
                <button
                  type="button"
                  onClick={onOpenDockManager}
                  aria-label="添加或挑选快捷网址"
                  className="squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-white/18 text-white/90 ring-1 ring-dashed ring-white/40 transition-colors hover:bg-white/28 hover:text-white cursor-pointer"
                >
                  <Plus className="h-5 w-5 stroke-[2]" />
                </button>
              </div>
            )}
          </div>

          {/* Quick Shuffle Wallpaper Tool */}
          {(showShuffle || isEditMode) && (
            <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(shuffleIdx)}>
              {renderTooltip(
                shuffleIdx,
                isEditMode
                  ? showShuffle
                    ? '点击隐藏「随机换壁纸」'
                    : '点击显示「随机换壁纸」'
                  : '随机切换一张壁纸'
              )}
              <motion.button
                type="button"
                onClick={isEditMode ? () => onToggleTool('shuffle') : onShuffleWallpaper}
                animate={getWaveMotion(shuffleIdx)}
                whileTap={{ scale: 0.95 }}
                transition={TRANSITION_FAST}
                aria-label={isEditMode ? '切换随机壁纸按钮显示状态' : '随机切换壁纸'}
                className={`block rounded-[13px] drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform transition-opacity ${
                  isEditMode && !showShuffle ? 'opacity-35 grayscale' : ''
                }`}
              >
                <span className="squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eeeeef]/96">
                  <GradientIconSvg iconKey="shuffle" className="h-[22px] w-[22px]" />
                </span>
              </motion.button>
              {isEditMode && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-1.5 -top-1.5 z-20 flex h-[18px] w-[18px] items-center justify-center rounded-full text-white shadow-md ring-1 ring-white/35 ${
                    showShuffle ? 'bg-slate-900/90' : 'bg-[#6bc219]'
                  }`}
                >
                  {showShuffle ? (
                    <X className="h-2.5 w-2.5 stroke-[2.5]" />
                  ) : (
                    <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
                  )}
                </span>
              )}
            </div>
          )}

          {/* Wallpaper Studio Tool */}
          {(showWallpaper || isEditMode) && (
            <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(wallpaperIdx)}>
              {renderTooltip(
                wallpaperIdx,
                isEditMode
                  ? showWallpaper
                    ? '点击隐藏「壁纸偏好」'
                    : '点击显示「壁纸偏好」'
                  : '壁纸与氛围偏好'
              )}
              <motion.button
                type="button"
                onClick={isEditMode ? () => onToggleTool('wallpaper') : onOpenWallpaper}
                animate={getWaveMotion(wallpaperIdx)}
                whileTap={{ scale: 0.95 }}
                transition={TRANSITION_FAST}
                aria-label={isEditMode ? '切换壁纸偏好按钮显示状态' : '自定义壁纸与外观'}
                className={`block rounded-[13px] drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform transition-opacity ${
                  isEditMode && !showWallpaper ? 'opacity-35 grayscale' : ''
                }`}
              >
                <span className="squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eeeeef]/96">
                  <GradientIconSvg iconKey="wallpaper" className="h-[22px] w-[22px]" />
                </span>
              </motion.button>
              {isEditMode && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-1.5 -top-1.5 z-20 flex h-[18px] w-[18px] items-center justify-center rounded-full text-white shadow-md ring-1 ring-white/35 ${
                    showWallpaper ? 'bg-slate-900/90' : 'bg-[#6bc219]'
                  }`}
                >
                  {showWallpaper ? (
                    <X className="h-2.5 w-2.5 stroke-[2.5]" />
                  ) : (
                    <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
                  )}
                </span>
              )}
            </div>
          )}
        </motion.nav>

        {/* Subtle Hover-Reveal Edit Trigger tucked neatly beside the Dock */}
        {!isEditMode && (
          <button
            type="button"
            onClick={() => setIsEditMode(true)}
            title="编辑底部捷径坞（也可右键任意图标）"
            aria-label="编辑底部捷径坞"
            className="glass-popover absolute -right-10 top-1/2 hidden sm:flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/16 bg-slate-950/48 text-white/80 opacity-0 shadow-md transition-all duration-200 hover:bg-slate-950/75 hover:text-white group-hover/dock:opacity-100 focus-visible:opacity-100 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Frosted Glass Context Menu (Right-click on dock or any icon) */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 4 }}
            transition={{ duration: 0.14, ease: EASE_FLUID }}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            role="menu"
            className="glass-popover fixed z-50 w-[188px] rounded-[16px] bg-white/92 p-1.5 text-slate-900 shadow-[0_18px_46px_rgba(2,6,23,0.28)] ring-1 ring-black/[0.07] dark:bg-[#1a1d24]/92 dark:text-slate-100 dark:ring-white/[0.1]"
          >
            {contextMenu.bookmark && (
              <>
                <div className="truncate px-2.5 py-1 text-[11px] font-medium text-slate-400">
                  {contextMenu.bookmark.title}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = contextMenu.bookmark;
                    setContextMenu(null);
                    if (target) onEditBookmark(target);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-slate-400" />
                  <span>编辑此网址</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = contextMenu.bookmark;
                    setContextMenu(null);
                    if (target) onRemoveFromDock(target.id);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>从捷径坞移除</span>
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-white/[0.08]" />
              </>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                setIsEditMode((prev) => !prev);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-slate-400" />
              <span>{isEditMode ? '退出拖拽编辑' : '就地拖拽排序 / 编辑'}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                onAddDockBookmark();
              }}
              disabled={bookmarks.length >= 12}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5 text-slate-400" />
              <span>新建网址到捷径坞</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                onOpenDockManager();
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <span>管理捷径坞内容…</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
