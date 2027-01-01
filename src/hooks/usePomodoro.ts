import { useCallback, useEffect, useRef, useState } from 'react';

export type PomodoroMode = 'focus' | 'short' | 'long';

export const POMODORO_MODES: Record<
  PomodoroMode,
  { label: string; minutes: number; durationSec: number }
> = {
  focus: { label: '专注', minutes: 25, durationSec: 25 * 60 },
  short: { label: '短休', minutes: 5, durationSec: 5 * 60 },
  long: { label: '长休', minutes: 15, durationSec: 15 * 60 },
};

const COUNT_STORAGE_KEY = 'cleartab_pomodoro_daily_v1';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function loadCompletedToday(): number {
  try {
    const raw = localStorage.getItem(COUNT_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date === getTodayKey() && typeof parsed.count === 'number') {
      return Math.max(0, parsed.count);
    }
    return 0;
  } catch {
    return 0;
  }
}

function saveCompletedToday(count: number): void {
  try {
    localStorage.setItem(
      COUNT_STORAGE_KEY,
      JSON.stringify({ date: getTodayKey(), count })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function playGentleChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99]; // Soft C5 -> E5 -> G5 chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.7);
    });

    window.setTimeout(() => {
      void ctx.close();
    }, 1500);
  } catch {
    // Ignore audio autoplay restrictions
  }
}

export interface PomodoroState {
  mode: PomodoroMode;
  remainingSec: number;
  totalSec: number;
  isRunning: boolean;
  isActiveSession: boolean;
  completedToday: number;
  formattedTime: string;
  progress: number;
  selectMode: (mode: PomodoroMode) => void;
  toggleRun: () => void;
  reset: () => void;
}

export function usePomodoro(onNotify: (msg: string) => void): PomodoroState {
  const [mode, setMode] = useState<PomodoroMode>('focus');
  const [remainingSec, setRemainingSec] = useState<number>(POMODORO_MODES.focus.durationSec);
  const [isRunning, setIsRunning] = useState(false);
  const [completedToday, setCompletedToday] = useState<number>(() => loadCompletedToday());

  const endAtRef = useRef<number | null>(null);
  const totalSec = POMODORO_MODES[mode].durationSec;

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      if (!endAtRef.current) return;
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemainingSec(left);

      if (left <= 0) {
        endAtRef.current = null;
        setIsRunning(false);
        playGentleChime();

        if (mode === 'focus') {
          setCompletedToday((prev) => {
            const next = prev + 1;
            saveCompletedToday(next);
            return next;
          });
          onNotify('一轮专注已完成，休息片刻吧');
          setMode('short');
          setRemainingSec(POMODORO_MODES.short.durationSec);
        } else {
          onNotify('休息结束，随时开启下一轮专注');
          setMode('focus');
          setRemainingSec(POMODORO_MODES.focus.durationSec);
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [isRunning, mode, onNotify]);

  const selectMode = useCallback((nextMode: PomodoroMode) => {
    endAtRef.current = null;
    setIsRunning(false);
    setMode(nextMode);
    setRemainingSec(POMODORO_MODES[nextMode].durationSec);
  }, []);

  const toggleRun = useCallback(() => {
    if (isRunning) {
      endAtRef.current = null;
      setIsRunning(false);
    } else {
      const startFrom = remainingSec > 0 ? remainingSec : POMODORO_MODES[mode].durationSec;
      setRemainingSec(startFrom);
      endAtRef.current = Date.now() + startFrom * 1000;
      setIsRunning(true);
    }
  }, [isRunning, remainingSec, mode]);

  const reset = useCallback(() => {
    endAtRef.current = null;
    setIsRunning(false);
    setRemainingSec(POMODORO_MODES[mode].durationSec);
  }, [mode]);

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress = Math.min(1, Math.max(0, 1 - remainingSec / totalSec));
  const isActiveSession = isRunning || remainingSec < totalSec;

  return {
    mode,
    remainingSec,
    totalSec,
    isRunning,
    isActiveSession,
    completedToday,
    formattedTime,
    progress,
    selectMode,
    toggleRun,
    reset,
  };
}
