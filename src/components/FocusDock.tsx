import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { BookmarkItem } from '../types/startpage';
import { EASE_FLUID, TRANSITION_FAST } from '../utils/motion';
import { BookmarkIconGlyph } from './BookmarkIconGlyph';
import { GradientIconSvg } from './GradientIcons';

interface FocusDockProps {
  bookmarks: BookmarkItem[];
  isSearchFocused: boolean;
  isGridActive: boolean;
  onToggleGrid: () => void;
  onShuffleWallpaper: () => void;
  onOpenWallpaper: () => void;
}

/**
 * Persistent LimeStart floating squircle dock anchored peacefully at bottom
 * across both Focus Mode and Grid Mode.
 */
export function FocusDock({
  bookmarks,
  isSearchFocused,
  isGridActive,
  onToggleGrid,
  onShuffleWallpaper,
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
          className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-950/84 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg ring-1 ring-white/10 backdrop-blur-md"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  );

  const shuffleIdx = bookmarks.length + 1;
  const wallpaperIdx = bookmarks.length + 2;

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
      className="glass-dock flex max-w-full items-center gap-2.5 rounded-[22px] px-3 py-2.5"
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

      {/* Indices 1..N: Quick Favorite Squircle Tiles */}
      <div className="flex items-center gap-2.5">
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
                className="block rounded-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
              >
                <BookmarkIconGlyph bookmark={bm} size="md" />
              </motion.a>
            </div>
          );
        })}
      </div>

      {/* Quick Shuffle Wallpaper */}
      <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(shuffleIdx)}>
        {renderTooltip(shuffleIdx, '随机切换一张壁纸')}
        <motion.button
          type="button"
          onClick={onShuffleWallpaper}
          animate={getWaveMotion(shuffleIdx)}
          whileTap={{ scale: 0.95 }}
          transition={TRANSITION_FAST}
          aria-label="随机切换壁纸"
          className="block rounded-[13px] drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
        >
          <span className="squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eeeeef]/96">
            <GradientIconSvg iconKey="shuffle" className="h-[22px] w-[22px]" />
          </span>
        </motion.button>
      </div>

      {/* Last Index: Wallpaper Studio (LimeStart Photo-Folder Gradient Icon) */}
      <div className="relative shrink-0" onMouseEnter={() => setHoveredIdx(wallpaperIdx)}>
        {renderTooltip(wallpaperIdx, '壁纸与氛围偏好')}
        <motion.button
          type="button"
          onClick={onOpenWallpaper}
          animate={getWaveMotion(wallpaperIdx)}
          whileTap={{ scale: 0.95 }}
          transition={TRANSITION_FAST}
          aria-label="自定义壁纸与外观"
          className="block rounded-[13px] drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 will-change-transform"
        >
          <span className="squircle-clip flex h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#eeeeef]/96">
            <GradientIconSvg iconKey="wallpaper" className="h-[22px] w-[22px]" />
          </span>
        </motion.button>
      </div>
    </motion.nav>
  );
}
