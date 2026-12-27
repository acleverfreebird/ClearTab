import {
  ArrowLeft,
  ArrowRight,
  Check,
  FolderPlus,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DragEvent, FormEvent, useState } from 'react';
import { BookmarkGroup, BookmarkItem } from '../types/startpage';
import { EASE_FLUID, SPRING_CRISP, TRANSITION_FAST } from '../utils/motion';
import { BookmarkIconGlyph } from './BookmarkIconGlyph';

interface BookmarkGridProps {
  groups: BookmarkGroup[];
  activeGroupId: string;
  showWidgetsTab: boolean;
  isWidgetsTabActive: boolean;
  bookmarks: BookmarkItem[];
  gridColumns: 4 | 5 | 6;
  onSelectGroup: (groupId: string) => void;
  onSelectWidgetsTab: () => void;
  onAddGroup: (name: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onAddBookmarkClick: () => void;
  onEditBookmark: (bookmark: BookmarkItem) => void;
  onDeleteBookmark: (id: string) => void;
  onReorderBookmark: (sourceId: string, targetId: string) => void;
  onMoveBookmark: (id: string, direction: -1 | 1) => void;
}

/**
 * Airy LimeStart-style centered square white-tile icon grid.
 * Crisp rounded-[20px] luminous tiles, clean 12px centered labels, translucent '+' add tile,
 * and whisper-quiet centered text tabs above.
 */
export function BookmarkGrid({
  groups,
  activeGroupId,
  showWidgetsTab,
  isWidgetsTabActive,
  bookmarks,
  gridColumns,
  onSelectGroup,
  onSelectWidgetsTab,
  onAddGroup,
  onDeleteGroup,
  onAddBookmarkClick,
  onEditBookmark,
  onDeleteBookmark,
  onReorderBookmark,
  onMoveBookmark,
}: BookmarkGridProps) {
  const [isManaging, setIsManaging] = useState(false);
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const visibleBookmarks = bookmarks.filter((item) => item.groupId === activeGroupId);

  const gridColsClass =
    gridColumns === 4
      ? 'grid-cols-3 sm:grid-cols-4 max-w-[520px]'
      : gridColumns === 6
        ? 'grid-cols-3 sm:grid-cols-5 md:grid-cols-6 max-w-[760px]'
        : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 max-w-[650px]';

  const handleCreateGroup = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    onAddGroup(trimmed);
    setNewGroupName('');
    setAddingGroup(false);
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, id: string) => {
    setDraggingId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = draggingId || event.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      onReorderBookmark(sourceId, targetId);
    }
    setDraggingId(null);
  };

  return (
    <section aria-label="快捷网址分组" className="w-full">
      {/* Whisper-quiet centered text tab bar */}
      <div className="mb-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {groups.map((group) => {
          const active = !isWidgetsTabActive && group.id === activeGroupId;
          return (
            <div key={group.id} className="relative flex items-center">
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                className={`relative pb-1.5 text-[13.5px] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'font-medium text-white'
                    : 'text-white/58 hover:text-white/90'
                }`}
              >
                {group.name}
                {active && (
                  <motion.span
                    layoutId="grid-tab-underline"
                    transition={SPRING_CRISP}
                    className="absolute inset-x-0.5 bottom-0 h-[2px] rounded-full bg-white/90"
                  />
                )}
              </button>

              {isManaging && groups.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteGroup(group.id)}
                  title={`删除「${group.name}」分组`}
                  aria-label={`删除 ${group.name} 分组`}
                  className="ml-1 mb-1 flex h-4 w-4 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-red-500/70 hover:text-white cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
          );
        })}

        {showWidgetsTab && (
          <>
            <span className="mb-1 h-3 w-px bg-white/22" aria-hidden="true" />
            <button
              type="button"
              onClick={onSelectWidgetsTab}
              className={`relative pb-1.5 text-[13.5px] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                isWidgetsTabActive
                  ? 'font-medium text-white'
                  : 'text-white/58 hover:text-white/90'
              }`}
            >
              桌面组件
              {isWidgetsTabActive && (
                <motion.span
                  layoutId="grid-tab-underline"
                  transition={SPRING_CRISP}
                  className="absolute inset-x-0.5 bottom-0 h-[2px] rounded-full bg-white/90"
                />
              )}
            </button>
          </>
        )}

        {/* Quiet inline tools (only when browsing bookmarks) */}
        {!isWidgetsTabActive && (
          <div className="mb-1 flex items-center gap-1.5 pl-1">
            {addingGroup ? (
              <motion.form
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={TRANSITION_FAST}
                onSubmit={handleCreateGroup}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  autoFocus
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="新分组"
                  maxLength={10}
                  className="h-6 w-22 rounded-md border border-white/25 bg-white/12 px-2 text-xs text-white placeholder:text-white/45 focus:border-white/60 focus:outline-none backdrop-blur-md"
                />
                <button
                  type="submit"
                  aria-label="确认创建分组"
                  className="flex h-6 w-6 items-center justify-center rounded-md bg-white/90 text-slate-900 hover:bg-white cursor-pointer"
                >
                  <Check className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingGroup(false);
                    setNewGroupName('');
                  }}
                  aria-label="取消新建分组"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-white/65 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAddingGroup(true)}
                  title="新建分组"
                  aria-label="新建分组"
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-white/48 transition-colors hover:bg-white/12 hover:text-white/90 cursor-pointer"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsManaging((prev) => !prev)}
                  title={isManaging ? '完成整理' : '整理与排序'}
                  aria-label={isManaging ? '完成整理' : '整理与排序'}
                  className={`flex h-6 items-center gap-1 rounded-lg px-1.5 text-xs transition-colors cursor-pointer ${
                    isManaging
                      ? 'bg-white/90 font-medium text-slate-900'
                      : 'text-white/48 hover:bg-white/12 hover:text-white/90'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {isManaging && <span>完成</span>}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Centered Airy Square App-Tile Grid (hidden when Widgets tab is active) */}
      {!isWidgetsTabActive && (
        <motion.div
          key={`tiles-${activeGroupId}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE_FLUID }}
          className={`mx-auto grid justify-items-center gap-x-5 gap-y-7 sm:gap-x-8 sm:gap-y-8 ${gridColsClass}`}
        >
          {visibleBookmarks.map((item, idx) => (
            <motion.div
              key={item.id}
              layout="position"
              transition={{ layout: SPRING_CRISP }}
              draggable={isManaging}
              onDragStart={(e) => handleDragStart(e as unknown as DragEvent<HTMLDivElement>, item.id)}
              onDragOver={(e) => {
                if (isManaging) e.preventDefault();
              }}
              onDrop={(e) => handleDrop(e as unknown as DragEvent<HTMLDivElement>, item.id)}
              onDragEnd={() => setDraggingId(null)}
              className={`group relative flex flex-col items-center ${
                draggingId === item.id ? 'opacity-50' : ''
              }`}
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (isManaging) e.preventDefault();
                }}
                className="flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-[22px]"
              >
                <div
                  className={`transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                    isManaging
                      ? ''
                      : 'group-hover:-translate-y-1 group-hover:scale-[1.03] group-active:scale-[0.97]'
                  }`}
                >
                  <BookmarkIconGlyph bookmark={item} size="tile" />
                </div>

                <span className="mt-2.5 max-w-[82px] truncate text-center text-xs font-normal text-white/90 drop-shadow-[0_1px_6px_rgba(2,6,23,0.45)]">
                  {item.title}
                </span>
              </a>

              {/* Subtle hover edit trigger in normal mode */}
              {!isManaging && (
                <button
                  type="button"
                  onClick={() => onEditBookmark(item)}
                  title="编辑网址"
                  aria-label={`编辑 ${item.title}`}
                  className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white/85 opacity-0 shadow-md backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 hover:bg-slate-900 hover:text-white focus-visible:opacity-100 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}

              {/* Clean manage/sort mini overlay */}
              {isManaging && (
                <>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(item.id)}
                    aria-label={`删除 ${item.title}`}
                    className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-500/90 text-white shadow-md hover:bg-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditBookmark(item)}
                    aria-label={`编辑 ${item.title}`}
                    className="absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-md hover:bg-slate-900 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>

                  <div className="mt-1 flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveBookmark(item.id, -1)}
                      aria-label="前移"
                      className="flex h-5 w-5 items-center justify-center rounded bg-white/15 text-white/85 hover:bg-white/25 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleBookmarks.length - 1}
                      onClick={() => onMoveBookmark(item.id, 1)}
                      aria-label="后移"
                      className="flex h-5 w-5 items-center justify-center rounded bg-white/15 text-white/85 hover:bg-white/25 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          ))}

          {/* Signature LimeStart Translucent Frosted '+' Add Shortcut Tile */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onAddBookmarkClick}
              aria-label="添加快捷网址"
              title="添加快捷网址"
              className="flex h-[68px] w-[68px] sm:h-[74px] sm:w-[74px] items-center justify-center rounded-[20px] bg-white/20 text-white/75 backdrop-blur-md transition-[transform,background-color,color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:bg-white/30 hover:text-white active:scale-[0.97] cursor-pointer"
            >
              <Plus className="h-7 w-7 stroke-[1.5]" />
            </button>
            <span className="mt-2.5 text-xs text-white/55">添加</span>
          </div>
        </motion.div>
      )}
    </section>
  );
}
