import { Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useEffect, useState } from 'react';
import { BOOKMARK_COLORS } from '../data/defaults';
import { BookmarkGroup, BookmarkIconMode, BookmarkItem } from '../types/startpage';
import { normalizeHttpUrl } from '../utils/browser';
import {
  MODAL_3D_EXIT,
  MODAL_3D_HOVER_CLOSE,
  MODAL_3D_IDLE,
  MODAL_3D_INITIAL,
  SPRING_MODAL,
  TRANSITION_FAST,
} from '../utils/motion';
import { BOOKMARK_GLYPH_OPTIONS, BookmarkIconGlyph } from './BookmarkIconGlyph';
import { GradientIconSvg } from './GradientIcons';

interface BookmarkModalProps {
  isOpen: boolean;
  editingBookmark: BookmarkItem | null;
  groups: BookmarkGroup[];
  defaultGroupId: string;
  isPinnedToDock?: boolean;
  defaultPinToDock?: boolean;
  onClose: () => void;
  onSave: (
    bookmark: Omit<BookmarkItem, 'id'>,
    editingId?: string,
    pinToDock?: boolean
  ) => void;
  onDelete?: (id: string) => void;
}

export function BookmarkModal({
  isOpen,
  editingBookmark,
  groups,
  defaultGroupId,
  isPinnedToDock = false,
  defaultPinToDock = false,
  onClose,
  onSave,
  onDelete,
}: BookmarkModalProps) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [groupId, setGroupId] = useState(defaultGroupId);
  const [iconMode, setIconMode] = useState<BookmarkIconMode>('favicon');
  const [iconKey, setIconKey] = useState('globe');
  const [color, setColor] = useState(BOOKMARK_COLORS[0]);
  const [pinToDock, setPinToDock] = useState(false);
  const [error, setError] = useState('');
  const [isHoveringClose, setIsHoveringClose] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsHoveringClose(false);
      return;
    }
    if (editingBookmark) {
      setTitle(editingBookmark.title);
      setUrl(editingBookmark.url);
      setGroupId(editingBookmark.groupId);
      setIconMode(editingBookmark.iconMode);
      setIconKey(editingBookmark.iconKey ?? 'globe');
      setColor(editingBookmark.color);
      setPinToDock(isPinnedToDock);
    } else {
      setTitle('');
      setUrl('');
      setGroupId(defaultGroupId);
      setIconMode('favicon');
      setIconKey('globe');
      setColor(BOOKMARK_COLORS[Math.floor(Math.random() * BOOKMARK_COLORS.length)]);
      setPinToDock(defaultPinToDock);
    }
    setError('');
  }, [isOpen, editingBookmark, defaultGroupId, isPinnedToDock, defaultPinToDock]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    if (!trimmedTitle) {
      setError('请输入网站名称');
      return;
    }
    if (!trimmedUrl) {
      setError('请输入网站链接');
      return;
    }

    const normalizedUrl = normalizeHttpUrl(trimmedUrl);
    if (!normalizedUrl) {
      setError('链接格式无效，例如 https://example.com');
      return;
    }

    onSave(
      {
        title: trimmedTitle,
        url: normalizedUrl,
        groupId,
        iconMode,
        iconKey,
        color,
      },
      editingBookmark?.id,
      pinToDock
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={TRANSITION_FAST}
          className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/38 p-4 backdrop-blur-[3px] [perspective:1200px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingBookmark ? '编辑快捷网址' : '添加快捷网址'}
          onClick={onClose}
        >
          <motion.div
            initial={MODAL_3D_INITIAL}
            animate={isHoveringClose ? MODAL_3D_HOVER_CLOSE : MODAL_3D_IDLE}
            exit={MODAL_3D_EXIT}
            transition={SPRING_MODAL}
            onClick={(e) => e.stopPropagation()}
            style={{ transformStyle: 'preserve-3d' }}
            className="w-full max-w-md rounded-[22px] bg-white p-6 text-slate-900 shadow-[0_28px_80px_rgba(2,6,23,0.28)] ring-1 ring-black/[0.08] dark:bg-[#14161a] dark:text-slate-100 dark:ring-white/[0.1] will-change-transform"
          >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BookmarkIconGlyph
              bookmark={{
                title: title || '新',
                url: url || 'https://example.com',
                iconMode,
                iconKey,
                color,
              }}
              size="md"
            />
            <div>
              <h2 className="text-base font-semibold">
                {editingBookmark ? '编辑快捷网址' : '添加快捷网址'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                自定义图标、配色与所属分组
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={() => setIsHoveringClose(true)}
            onMouseLeave={() => setIsHoveringClose(false)}
            onFocus={() => setIsHoveringClose(true)}
            onBlur={() => setIsHoveringClose(false)}
            title="关闭"
            aria-label="关闭弹窗"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] text-slate-500 transition-colors hover:bg-black/[0.06] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.1] dark:hover:text-white cursor-pointer"
          >
            <X className="h-[18px] w-[18px] stroke-[1.75]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              网站名称
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="例如：GitHub、少数派"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-lime-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              网站链接
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError('');
              }}
              placeholder="https://github.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-lime-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-lime-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              所属分组
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-lime-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-lime-400"
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              图标样式
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { id: 'favicon', label: '智能图标' },
                  { id: 'icon', label: '精选图形' },
                  { id: 'monogram', label: '首字徽标' },
                ] as { id: BookmarkIconMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setIconMode(tab.id)}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    iconMode === tab.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {iconMode === 'icon' && (
            <div className="grid grid-cols-7 gap-1.5">
              {BOOKMARK_GLYPH_OPTIONS.map(({ key, label, defaultColor, gradient }) => (
                <button
                  key={key}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => {
                    setIconKey(key);
                    setColor(defaultColor);
                  }}
                  className={`flex h-10 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                    iconKey === key
                      ? 'border-lime-600 bg-lime-500/12 ring-1 ring-lime-500/30 dark:border-lime-400 dark:bg-lime-400/12'
                      : 'border-slate-200/80 bg-[#f5f6f8] hover:border-slate-300 hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <GradientIconSvg iconKey={key} gradient={gradient} className="h-[22px] w-[22px]" />
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              图标渐变色（用于精选图形自定义与首字徽标）
            </label>
            <div className="flex flex-wrap gap-2">
              {BOOKMARK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`选择颜色 ${hex}`}
                  onClick={() => setColor(hex)}
                  className={`h-7 w-7 rounded-lg transition-transform cursor-pointer ${
                    color === hex ? 'scale-110 ring-2 ring-lime-500 ring-offset-2 dark:ring-offset-slate-900' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
            <div>
              <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                固定到底部捷径坞
              </div>
              <div className="text-[11px] text-slate-400">
                开启后将常驻显示在底部快捷入口栏中
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pinToDock}
              aria-label="固定到底部捷径坞"
              onClick={() => setPinToDock((prev) => !prev)}
              className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                pinToDock ? 'bg-[#6bc219] dark:bg-lime-500' : 'bg-[#d4d6dc] dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-[16px] w-[16px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] transition-transform duration-200 ${
                  pinToDock ? 'translate-x-[19px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between pt-2">
            {editingBookmark && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingBookmark.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>删除网址</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-xl bg-lime-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-lime-700 dark:bg-lime-400 dark:text-slate-950 dark:hover:bg-lime-300 cursor-pointer whitespace-nowrap"
              >
                {editingBookmark ? '保存修改' : '确认添加'}
              </button>
            </div>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
