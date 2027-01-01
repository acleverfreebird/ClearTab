import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { ReactNode, useMemo, useState } from 'react';
import { TRANSITION_FAST } from '../../utils/motion';
import { WidgetCard } from './WidgetCard';

interface CalendarWidgetProps {
  reorderBar?: ReactNode;
}

const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'];

export function CalendarWidget({ reorderBar }: CalendarWidgetProps) {
  const [calendarDate, setCalendarDate] = useState<Date>(() => new Date());

  const calendarCells = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const totalDays = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: (number | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calendarDate]);

  const today = new Date();
  const isCurrentCalendarMonth =
    calendarDate.getFullYear() === today.getFullYear() &&
    calendarDate.getMonth() === today.getMonth();

  const monthKey = `${calendarDate.getFullYear()}-${calendarDate.getMonth()}`;

  return (
    <WidgetCard>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium tabular-nums text-white/95">
            {calendarDate.getFullYear()}年{calendarDate.getMonth() + 1}月
          </h3>
          {!isCurrentCalendarMonth && (
            <button
              type="button"
              onClick={() => setCalendarDate(new Date())}
              className="text-xs text-lime-300 hover:text-lime-200 cursor-pointer"
            >
              今天
            </button>
          )}
        </div>

        {reorderBar ?? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setCalendarDate(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                )
              }
              aria-label="上个月"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCalendarDate(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                )
              }
              aria-label="下个月"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px] text-white/45">
        {WEEKDAY_SHORT.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <motion.div
        key={monthKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={TRANSITION_FAST}
        className="mt-1 grid grid-cols-7 gap-1 text-center text-xs tabular-nums"
      >
        {calendarCells.map((day, idx) => {
          const isToday = isCurrentCalendarMonth && day === today.getDate();
          return (
            <div
              key={idx}
              className={`flex h-7 items-center justify-center rounded-lg transition-colors ${
                day === null
                  ? ''
                  : isToday
                    ? 'bg-lime-400 font-semibold text-slate-950 shadow-sm'
                    : 'text-white/82 hover:bg-white/10'
              }`}
            >
              {day ?? ''}
            </div>
          );
        })}
      </motion.div>
    </WidgetCard>
  );
}
