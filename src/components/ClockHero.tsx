import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ClockSettings, ViewMode } from '../types/startpage';
import { EASE_FLUID } from '../utils/motion';

interface ClockHeroProps {
  clock: ClockSettings;
  viewMode: ViewMode;
  isSearchFocused?: boolean;
  onToggleMode: () => void;
}

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

/**
 * Airy, minimalist LimeStart-proportioned ClockHero.
 * Persistent single instance that glides smoothly without unmounting.
 */
export function ClockHero({
  clock,
  viewMode,
  isSearchFocused = false,
  onToggleMode,
}: ClockHeroProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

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
        title={isGrid ? '点击返回纯净模式' : '点击展开网址图标网格'}
        className="group relative flex flex-col items-center rounded-2xl px-5 py-1 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
      >
        <div className="font-display text-[54px] sm:text-[64px] font-light leading-none tabular-nums tracking-[0.02em] text-white drop-shadow-[0_2px_18px_rgba(2,6,23,0.28)]">
          <span>{displayHours}</span>
          <span className="mx-0.5 opacity-90">:</span>
          <span>{minutes}</span>
          {clock.showSeconds && (
            <>
              <span className="mx-0.5 opacity-70">:</span>
              <span className="opacity-90">{seconds}</span>
            </>
          )}
          {period && (
            <span className="ml-2 align-baseline text-lg sm:text-xl font-normal tracking-wide text-white/80">
              {period}
            </span>
          )}
        </div>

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
    </motion.div>
  );
}
