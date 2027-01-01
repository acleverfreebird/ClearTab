import { Pause, Play, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { POMODORO_MODES, PomodoroMode, PomodoroState } from '../../hooks/usePomodoro';
import { SPRING_CRISP } from '../../utils/motion';
import { WidgetCard } from './WidgetCard';

interface PomodoroWidgetProps {
  pomodoro: PomodoroState;
  reorderBar?: ReactNode;
}

const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function PomodoroWidget({ pomodoro, reorderBar }: PomodoroWidgetProps) {
  const dashOffset = RING_CIRCUMFERENCE * (1 - pomodoro.progress);

  return (
    <WidgetCard className="justify-between">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="relative flex items-center gap-0.5 rounded-xl bg-white/8 p-0.5">
          {(['focus', 'short', 'long'] as PomodoroMode[]).map((m) => {
            const active = pomodoro.mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => pomodoro.selectMode(m)}
                className={`relative z-10 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-slate-900' : 'text-white/72 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="pomodoro-mode-bg"
                    transition={SPRING_CRISP}
                    className="absolute inset-0 -z-10 rounded-lg bg-white/95"
                  />
                )}
                {POMODORO_MODES[m].label}
              </button>
            );
          })}
        </div>

        {reorderBar ?? (
          <span className="text-xs text-white/55 tabular-nums">
            今日 {pomodoro.completedToday} 轮
          </span>
        )}
      </div>

      <div className="my-1 flex flex-col items-center justify-center">
        <div className="relative flex h-[126px] w-[126px] items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 120 120"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="4.5"
            />
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              stroke={pomodoro.mode === 'focus' ? '#a3e635' : '#38bdf8'}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-num text-[28px] font-light tracking-tight text-white">
              {pomodoro.formattedTime}
            </span>
            <span className="mt-0.5 text-[11px] text-white/55">
              {pomodoro.isRunning
                ? pomodoro.mode === 'focus'
                  ? '专注进行中'
                  : '放松片刻'
                : `${POMODORO_MODES[pomodoro.mode].minutes} 分钟`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={pomodoro.toggleRun}
          className={`flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs font-medium transition-colors cursor-pointer ${
            pomodoro.isRunning
              ? 'bg-white/18 text-white hover:bg-white/26'
              : 'bg-lime-400 text-slate-950 hover:bg-lime-300'
          }`}
        >
          {pomodoro.isRunning ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span>暂停</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{pomodoro.isActiveSession ? '继续' : '开始专注'}</span>
            </>
          )}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={pomodoro.reset}
          disabled={!pomodoro.isActiveSession}
          aria-label="重置计时"
          title="重置计时"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/75 transition-colors hover:bg-white/18 hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </motion.button>
      </div>
    </WidgetCard>
  );
}
