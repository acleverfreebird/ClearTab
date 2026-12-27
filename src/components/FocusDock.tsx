import { Image as ImageIcon, LayoutGrid } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { BookmarkItem } from '../types/startpage';
import { EASE_FLUID, TRANSITION_FAST } from '../utils/motion';
import { BookmarkIconGlyph } from './BookmarkIconGlyph';

interface FocusDockProps {
  bookmarks: BookmarkItem[];
  isSearchFocused: boolean;
  isGridActive: boolean;
  onToggleGrid: () => void;
  onOpenWallpaper: () => void;
}

/**
 * Persistent LimeStart floating dock anchored peacefully at bottom
 * across both Focus Mode and Grid Mode.
 */
export function FocusDock({
  bookmarks,
  isSearchFocused,
  isGridActive,
  onToggleGrid,
  onOpenWallpaper,
}: FocusDockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const getWaveMotion = (idx: number) => {
    if (hoveredIdx === null) return { y: 0, scale: 1 };
    const dist = Math.abs(idx - hoveredIdx);
    if (dist === 0) return { y: -5, scale: 1.1 };
    if (dist === 1) return { y: -2, scale: 1.04 };
    return { y: 0, scale: 1 };
  };

  const renderTooltip = (idx: number, label: string) => (
    <AnimatePresence>
      {hoveredIdx === idx && (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 2 }}
          transition={{ duration: 0.14, ease: EASE_FLUID }}
          className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur-md"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  );

  const wallpaperIdx = bookmarks.length + 1;

  return (
    <motion.nav
      aria-label="快捷入口栏"
      onMouseLeave={() => setHoveredIdx(null)}
      animate={{
        opacity: isSearchFocused && !isGridActive ? 0.55 : 1,
        y: isSearchFocused && !isGridActive ? 3 : 0,
      }}
      whileHover={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: EASE_FLUID }}
      className="flex max-w-full items-center gap-2 rounded-2xl border border-white/14 bg-slate-950/32 px-2.5 py-2 shadow-[0_10px_32px_rgba(2,6,23,0.26)] backdrop-blur-xl"
    >
      {/* Index 0: Grid Mode Toggle */}
      <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(0)}>
        {renderTooltip(0, isGridActive ? '返回搜索视图 (Esc)' : '展开全部网址与组件 (Tab)')}
        <motion.button
          type="button"
          onClick={onToggleGrid}
          animate={getWaveMotion(0)}
          whileTap={{ scale: 0.95 }}
          transition={TRANSITION_FAST}
          aria-label={isGridActive ? '返回搜索视图' : '展开全部网址与组件'}
          className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-[0_3px_12px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform ${
            isGridActive
              ? 'bg-indigo-500 text-white'
              : 'bg-white/95 text-indigo-600'
          }`}
        >
          <LayoutGrid className="h-5 w-5" />
        </motion.button>
      </div>

      {bookmarks.length > 0 && (
        <span className="h-6 w-px shrink-0 bg-white/15" aria-hidden="true" />
      )}

      {/* Indices 1..N: Quick Favorite Tiles */}
      <div className="flex items-center gap-2">
        {bookmarks.map((bm, idx) => {
          const itemIdx = idx + 1;
          return (
            <div
              key={bm.id}
              className="relative shrink-0"
              onMouseEnter={() => setHoveredIdx(itemIdx)}
            >
              {renderTooltip(itemIdx, bm.title)}
              <motion.a
                href={bm.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={bm.title}
                animate={getWaveMotion(itemIdx)}
                whileTap={{ scale: 0.95 }}
                transition={TRANSITION_FAST}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
              >
                <BookmarkIconGlyph bookmark={bm} size="md" />
              </motion.a>
            </div>
          );
        })}
      </div>

      <span className="h-6 w-px shrink-0 bg-white/15" aria-hidden="true" />

      {/* Last Index: Wallpaper Studio */}
      <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(wallpaperIdx)}>
        {renderTooltip(wallpaperIdx, '更换壁纸与外观')}
        <motion.button
          type="button"
          onClick={onOpenWallpaper}
          animate={getWaveMotion(wallpaperIdx)}
          whileTap={{ scale: 0.95 }}
          transition={TRANSITION_FAST}
          aria-label="自定义壁纸与外观"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-lime-600 shadow-[0_3px_12px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
        >
          <ImageIcon className="h-5 w-5" />
        </motion.button>
      </div>
    </motion.nav>
  );
}
