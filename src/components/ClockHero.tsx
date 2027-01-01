import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MouseEvent, useEffect, useRef, useState } from 'react';
import { ClockSettings, ViewMode } from '../types/startpage';
import { EASE_FLUID } from '../utils/motion';
import {
  CLOCK_FONT_OPTIONS,
  CLOCK_WEIGHT_OPTIONS,
  ClockTimeDisplay,
} from './ClockTypography';

interface ClockHeroProps {
  clock: ClockSettings;
  viewMode: ViewMode;
  isSearchFocused?: boolean;
  onToggleMode: () => void;
  onUpdateClock: (patch: Partial<ClockSettings>) => void;
}

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

/**
 * Airy, minimalist LimeStart-proportioned ClockHero.
 * Persistent single instance that glides smoothly without unmounting.
 * Right-click the clock to quickly switch font styles (including Minecraft pixel) or weight.
 */
export function ClockHero({
  clock,
  viewMode,
  isSearchFocused = false,
  onToggleMode,
  onUpdateClock,
}: ClockHeroProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!menuPos) return;
    const handleOutside = (event: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuPos(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuPos(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuPos]);

  const rawHours = now.getHours();
  const displayHours = clock.use24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const period = !clock.use24Hour ? (rawHours >= 12 ? 'PM' : 'AM') : '';

  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekday = WEEKDAYS_ZH[now.getDay()];

  const isGrid = viewMode === 'grid';

  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const menuWidth = 228;
    const menuHeight = 320;
    const x = Math.min(window.innerWidth - menuWidth - 12, Math.max(12, event.clientX));
    const y = Math.min(window.innerHeight - menuHeight - 12, Math.max(12, event.clientY + 6));
    setMenuPos({ x, y });
  };

  return (
    <motion.div
      animate={{
        scale: isGrid ? 0.92 : isSearchFocused ? 0.96 : 1,
        y: !isGrid && isSearchFocused ? -4 : 0,
      }}
      transition={{ duration: 0.34, ease: EASE_FLUID }}
      className="flex flex-col items-center text-center select-none will-change-transform"
    >
      <button
        type="button"
        onClick={onToggleMode}
        onContextMenu={handleContextMenu}
        title={
          isGrid
            ? '点击返回纯净模式（右键切换时钟字体）'
            : '点击展开网址图标网格（右键切换时钟字体）'
        }
        className="group relative flex flex-col items-center rounded-2xl px-5 py-1 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
      >
        <ClockTimeDisplay
          hours={displayHours}
          minutes={minutes}
          seconds={clock.showSeconds ? seconds : undefined}
          period={period || undefined}
          fontFamily={clock.fontFamily}
          fontWeight={clock.fontWeight}
        />

        {clock.showDate && (
          <div className="mt-2 flex items-center gap-2 text-xs sm:text-sm text-white/80 drop-shadow-[0_1px_8px_rgba(2,6,23,0.38)]">
            <span className="tabular-nums">
              {month}月{day}日
            </span>
            <span aria-hidden="true" className="opacity-55">
              ·
            </span>
            <span>{weekday}</span>
          </div>
        )}
      </button>

      {/* Right-Click Quick Clock Font & Weight Popover */}
      <AnimatePresence>
        {menuPos && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.94, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.14, ease: EASE_FLUID }}
            style={{ left: menuPos.x, top: menuPos.y }}
            role="menu"
            className="glass-popover fixed z-50 w-[228px] rounded-[16px] bg-white/92 p-2 text-left text-slate-900 shadow-[0_18px_46px_rgba(2,6,23,0.28)] ring-1 ring-black/[0.07] dark:bg-[#1a1d24]/92 dark:text-slate-100 dark:ring-white/[0.1]"
          >
            <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
              时钟字体粗细
            </div>
            <div className="mb-2 grid grid-cols-4 gap-1 rounded-[10px] bg-black/[0.05] p-1 dark:bg-white/[0.08]">
              {CLOCK_WEIGHT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateClock({ fontWeight: opt.id })}
                  className={`rounded-[7px] py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    clock.fontWeight === opt.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="my-1 border-t border-slate-100 dark:border-white/[0.08]" />
            <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
              切换时间字体
            </div>
            <div className="space-y-0.5">
              {CLOCK_FONT_OPTIONS.map((opt) => {
                const active = clock.fontFamily === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onUpdateClock({ fontFamily: opt.id });
                      setMenuPos(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#6bc219]/14 font-medium text-[#4d930e] dark:bg-lime-400/14 dark:text-lime-300'
                        : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <span>
                      {opt.label}
                      <span className="ml-1.5 text-[10px] opacity-60">{opt.subtitle}</span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
