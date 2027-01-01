import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DragEvent, useEffect, useMemo, useState } from 'react';
import { BookmarkGroup, BookmarkItem } from '../types/startpage';
import {
  MODAL_3D_EXIT,
  MODAL_3D_HOVER_CLOSE,
  MODAL_3D_IDLE,
  MODAL_3D_INITIAL,
  SPRING_CRISP,
  SPRING_MODAL,
  TRANSITION_FAST,
} from '../utils/motion';
import { BookmarkIconGlyph } from './BookmarkIconGlyph';
import { GradientIconSvg } from './GradientIcons';

interface DockEditorModalProps {
  isOpen: boolean;
  bookmarks: BookmarkItem[];
  groups: BookmarkGroup[];
  dockBookmarkIds: string[];
  dockShowShuffle: boolean;
  dockShowWallpaper: boolean;
  onClose: () => void;
  onTogglePinBookmark: (bookmarkId: string) => void;
  onReorderDock: (sourceId: string, targetId: string) => void;
  onMoveDockItem: (bookmarkId: string, direction: -1 | 1) => void;
  onEditBookmark: (bookmark: BookmarkItem) => void;
  onAddDockBookmark: () => void;
  onToggleTool: (tool: 'shuffle' | 'wallpaper') => void;
  onResetDock: () => void;
}

const MAX_DOCK_BOOKMARKS = 12;

function DockSwitch({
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
      className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
        checked ? 'bg-[#6bc219] dark:bg-lime-500' : 'bg-[#d4d6dc] dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] transition-transform duration-200 ${
          checked ? 'translate-x-[21px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export function DockEditorModal({
  isOpen,
  bookmarks,
  groups,
  dockBookmarkIds,
  dockShowShuffle,
  dockShowWallpaper,
  onClose,
  onTogglePinBookmark,
  onReorderDock,
  onMoveDockItem,
  onEditBookmark,
  onAddDockBookmark,
  onToggleTool,
  onResetDock,
}: DockEditorModalProps) {
  const [isHoveringClose, setIsHoveringClose] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [armedDragId, setArmedDragId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsHoveringClose(false);
      setArmedDragId(null);
      setDraggingId(null);
      setDragOverId(null);
    }
  }, [isOpen]);

  const bookmarkMap = useMemo(
    () => new Map(bookmarks.map((bm) => [bm.id, bm])),
    [bookmarks]
  );

  const pinnedBookmarks = useMemo(
    () =>
      dockBookmarkIds
        .map((id) => bookmarkMap.get(id))
        .filter((bm): bm is BookmarkItem => Boolean(bm)),
    [dockBookmarkIds, bookmarkMap]
  );

  const pinnedSet = useMemo(() => new Set(dockBookmarkIds), [dockBookmarkIds]);

  const libraryBookmarks = useMemo(() => {
    if (selectedGroupId === 'all') return bookmarks;
    return bookmarks.filter((bm) => bm.groupId === selectedGroupId);
  }, [bookmarks, selectedGroupId]);

  const formatHost = (rawUrl: string) => {
    try {
      return new URL(rawUrl).hostname.replace(/^www\./, '');
    } catch {
      return rawUrl;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/38 p-3 sm:p-5 backdrop-blur-[3px] [perspective:1200px]"
          role="dialog"
          aria-modal="true"
          aria-label="编辑底部捷径坞内容"
          onClick={onClose}
        >
          <motion.div
            initial={MODAL_3D_INITIAL}
            animate={isHoveringClose ? MODAL_3D_HOVER_CLOSE : MODAL_3D_IDLE}
            exit={MODAL_3D_EXIT}
            transition={SPRING_MODAL}
            onClick={(e) => e.stopPropagation()}
            style={{ transformStyle: 'preserve-3d' }}
            className="flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[22px] bg-[#f4f5f7] text-slate-900 shadow-[0_28px_80px_rgba(2,6,23,0.28)] ring-1 ring-black/[0.08] dark:bg-[#14161a] dark:text-slate-100 dark:ring-white/[0.1] will-change-transform"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-black/[0.06] bg-white px-6 py-4 dark:border-white/[0.08] dark:bg-[#1a1d24]">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  编辑底部捷径坞
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  自定义底部常驻图标、拖拽调整顺序，或开关右侧快捷工具
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={() => setIsHoveringClose(true)}
                onMouseLeave={() => setIsHoveringClose(false)}
                onFocus={() => setIsHoveringClose(true)}
                onBlur={() => setIsHoveringClose(false)}
                title="关闭"
                aria-label="关闭捷径坞编辑弹窗"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] text-slate-500 transition-colors hover:bg-black/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.1] dark:hover:text-white cursor-pointer"
              >
                <X className="h-[18px] w-[18px] stroke-[1.75]" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="minimal-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Live Mini Dock Preview */}
              <div className="flex flex-col items-center rounded-[16px] bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 px-4 py-4 shadow-inner">
                <span className="mb-2.5 text-[11px] text-white/55">实时预览</span>
                <div className="glass-dock flex max-w-full items-center gap-2 overflow-x-auto rounded-[18px] px-2.5 py-2">
                  <span className="squircle-clip flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eeeeef]/96">
                    <GradientIconSvg
                      iconKey="appgrid"
                      gradient={['#5ea8fc', '#9078f6']}
                      className="h-[18px] w-[18px]"
                    />
                  </span>
                  {pinnedBookmarks.map((bm) => (
                    <div key={bm.id} className="shrink-0" title={bm.title}>
                      <BookmarkIconGlyph bookmark={bm} size="sm" />
                    </div>
                  ))}
                  {dockShowShuffle && (
                    <span className="squircle-clip flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eeeeef]/96">
                      <GradientIconSvg iconKey="shuffle" className="h-[18px] w-[18px]" />
                    </span>
                  )}
                  {dockShowWallpaper && (
                    <span className="squircle-clip flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eeeeef]/96">
                      <GradientIconSvg iconKey="wallpaper" className="h-[18px] w-[18px]" />
                    </span>
                  )}
                </div>
              </div>

              {/* Section 1: Pinned Bookmarks Order & Edit */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                  <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                    已固定图标
                    <span className="ml-1.5 font-mono-num text-xs font-normal text-slate-400">
                      ({pinnedBookmarks.length} / {MAX_DOCK_BOOKMARKS})
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={onAddDockBookmark}
                    disabled={pinnedBookmarks.length >= MAX_DOCK_BOOKMARKS}
                    className="flex items-center gap-1 rounded-[9px] bg-[#6bc219] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[#5eb014] disabled:opacity-40 dark:bg-lime-400 dark:text-slate-950 dark:hover:bg-lime-300 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>新建网址</span>
                  </button>
                </div>

                {pinnedBookmarks.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-slate-300 bg-white/70 px-4 py-6 text-center text-xs text-slate-400 dark:border-slate-700 dark:bg-[#1e2128]/70">
                    当前捷径坞未固定任何网址，可点击右上角「新建网址」或从下方书签库勾选添加
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {pinnedBookmarks.map((bm, index) => {
                      const isDragOver = dragOverId === bm.id && draggingId !== bm.id;
                      return (
                        <motion.div
                          key={bm.id}
                          layout="position"
                          transition={SPRING_CRISP}
                          draggable={armedDragId === bm.id}
                          onDragStart={(e) => {
                            const de = e as unknown as DragEvent<HTMLDivElement>;
                            setDraggingId(bm.id);
                            de.dataTransfer.effectAllowed = 'move';
                            de.dataTransfer.setData('text/plain', bm.id);
                          }}
                          onDragOver={(e) => {
                            if (!draggingId || draggingId === bm.id) return;
                            const de = e as unknown as DragEvent<HTMLDivElement>;
                            de.preventDefault();
                            setDragOverId(bm.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverId === bm.id) setDragOverId(null);
                          }}
                          onDrop={(e) => {
                            const de = e as unknown as DragEvent<HTMLDivElement>;
                            de.preventDefault();
                            const sourceId = draggingId ?? de.dataTransfer.getData('text/plain');
                            if (sourceId && sourceId !== bm.id) {
                              onReorderDock(sourceId, bm.id);
                            }
                            setArmedDragId(null);
                            setDraggingId(null);
                            setDragOverId(null);
                          }}
                          onDragEnd={() => {
                            setArmedDragId(null);
                            setDraggingId(null);
                            setDragOverId(null);
                          }}
                          className={`flex items-center justify-between gap-3 rounded-[13px] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all dark:bg-[#1e2128] ${
                            draggingId === bm.id ? 'opacity-45' : ''
                          } ${isDragOver ? 'ring-2 ring-[#6bc219] dark:ring-lime-400' : ''}`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              onMouseDown={() => setArmedDragId(bm.id)}
                              onMouseUp={() => setArmedDragId(null)}
                              onMouseLeave={() => {
                                if (!draggingId) setArmedDragId(null);
                              }}
                              title="按住拖拽排序"
                              className="flex h-7 w-5 shrink-0 cursor-grab active:cursor-grabbing items-center justify-center text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-300"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                            <BookmarkIconGlyph bookmark={bm} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-medium text-slate-900 dark:text-slate-100">
                                {bm.title}
                              </div>
                              <div className="truncate text-[11px] text-slate-400">
                                {formatHost(bm.url)}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => onMoveDockItem(bm.id, -1)}
                              title="前移"
                              aria-label={`前移 ${bm.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === pinnedBookmarks.length - 1}
                              onClick={() => onMoveDockItem(bm.id, 1)}
                              title="后移"
                              aria-label={`后移 ${bm.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditBookmark(bm)}
                              title="编辑名称、链接与图标"
                              aria-label={`编辑 ${bm.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onTogglePinBookmark(bm.id)}
                              title="从捷径坞移除"
                              aria-label={`从捷径坞移除 ${bm.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 2: Pick Existing Bookmarks from Library */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <h3 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                    从书签库挑选固定
                  </h3>
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId('all')}
                      className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        selectedGroupId === 'all'
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-black/[0.05] text-slate-600 hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-slate-300'
                      }`}
                    >
                      全部
                    </button>
                    {groups.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setSelectedGroupId(grp.id)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          selectedGroupId === grp.id
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'bg-black/[0.05] text-slate-600 hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-slate-300'
                        }`}
                      >
                        {grp.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {libraryBookmarks.map((bm) => {
                    const isPinned = pinnedSet.has(bm.id);
                    const disabled = !isPinned && pinnedBookmarks.length >= MAX_DOCK_BOOKMARKS;
                    return (
                      <button
                        key={bm.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => onTogglePinBookmark(bm.id)}
                        className={`flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isPinned
                            ? 'bg-[#6bc219]/12 ring-1 ring-[#6bc219]/45 dark:bg-lime-400/12 dark:ring-lime-400/40'
                            : 'bg-white hover:bg-slate-50 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128] dark:hover:bg-[#252933]'
                        }`}
                      >
                        <BookmarkIconGlyph bookmark={bm} size="sm" />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                          {bm.title}
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            isPinned
                              ? 'bg-[#6bc219] text-white dark:bg-lime-400 dark:text-slate-950'
                              : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                          }`}
                        >
                          {isPinned ? (
                            <Check className="h-3 w-3 stroke-[2.5]" />
                          ) : (
                            <Plus className="h-3 w-3" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Built-in Right-Side Utility Tools */}
              <div>
                <h3 className="mb-2.5 px-0.5 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                  右侧快捷工具按钮
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-[13px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                    <div className="flex items-center gap-3">
                      <span className="squircle-clip flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#eeeeef]">
                        <GradientIconSvg iconKey="shuffle" className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <div className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                          随机切换壁纸
                        </div>
                        <div className="text-[11px] text-slate-400">
                          一键轮换精选风景壁纸
                        </div>
                      </div>
                    </div>
                    <DockSwitch
                      checked={dockShowShuffle}
                      ariaLabel="显示随机切换壁纸按钮"
                      onToggle={() => onToggleTool('shuffle')}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-[13px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:bg-[#1e2128]">
                    <div className="flex items-center gap-3">
                      <span className="squircle-clip flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#eeeeef]">
                        <GradientIconSvg iconKey="wallpaper" className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <div className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                          壁纸与氛围偏好
                        </div>
                        <div className="text-[11px] text-slate-400">
                          快速直达壁纸选择、模糊度与动态氛围设置
                        </div>
                      </div>
                    </div>
                    <DockSwitch
                      checked={dockShowWallpaper}
                      ariaLabel="显示壁纸偏好按钮"
                      onToggle={() => onToggleTool('wallpaper')}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-black/[0.06] bg-white px-6 py-3.5 dark:border-white/[0.08] dark:bg-[#1a1d24]">
              <button
                type="button"
                onClick={onResetDock}
                className="flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>恢复默认捷径坞</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[10px] bg-[#6bc219] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#5eb014] dark:bg-lime-400 dark:text-slate-950 dark:hover:bg-lime-300 cursor-pointer"
              >
                完成
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
