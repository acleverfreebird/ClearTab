import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { PomodoroState } from '../hooks/usePomodoro';
import {
  TodoItem,
  WeatherCity,
  WeatherSnapshot,
  WidgetConfig,
  WidgetType,
} from '../types/startpage';
import { CalendarWidget } from './widgets/CalendarWidget';
import { PomodoroWidget } from './widgets/PomodoroWidget';
import { QuoteWidget } from './widgets/QuoteWidget';
import { TodoNotesWidget } from './widgets/TodoNotesWidget';
import { WeatherWidget } from './widgets/WeatherWidget';

interface DesktopWidgetsProps {
  widgets: WidgetConfig[];
  todos: TodoItem[];
  noteContent: string;
  weatherCity: WeatherCity;
  weather: WeatherSnapshot | null;
  weatherLoading: boolean;
  quoteIndex: number;
  customQuote: string;
  pomodoro: PomodoroState;
  onToggleTodo: (id: string) => void;
  onAddTodo: (text: string) => void;
  onDeleteTodo: (id: string) => void;
  onClearDoneTodos: () => void;
  onUpdateNote: (content: string) => void;
  onSelectCity: (city: WeatherCity) => void;
  onRefreshWeather: () => void;
  onNextQuote: () => void;
  onSaveCustomQuote: (quote: string) => void;
  onMoveWidget: (id: WidgetType, direction: -1 | 1) => void;
  onOpenWidgetSettings: () => void;
  onNotify: (msg: string) => void;
}

export function DesktopWidgets({
  widgets,
  todos,
  noteContent,
  weatherCity,
  weather,
  weatherLoading,
  quoteIndex,
  customQuote,
  pomodoro,
  onToggleTodo,
  onAddTodo,
  onDeleteTodo,
  onClearDoneTodos,
  onUpdateNote,
  onSelectCity,
  onRefreshWeather,
  onNextQuote,
  onSaveCustomQuote,
  onMoveWidget,
  onOpenWidgetSettings,
  onNotify,
}: DesktopWidgetsProps) {
  const [sortMode, setSortMode] = useState(false);
  const enabledWidgets = useMemo(() => widgets.filter((w) => w.enabled), [widgets]);

  if (enabledWidgets.length === 0) {
    return (
      <section aria-label="桌面组件" className="w-full">
        <div className="flex items-center justify-between rounded-[22px] border border-dashed border-white/25 bg-white/14 px-5 py-4 text-sm text-white/80 shadow-[0_12px_36px_rgba(2,6,23,0.14)] backdrop-blur-2xl">
          <span>已隐藏全部桌面组件，保持极致纯净。</span>
          <button
            type="button"
            onClick={onOpenWidgetSettings}
            className="rounded-xl bg-white/12 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 cursor-pointer whitespace-nowrap"
          >
            管理组件
          </button>
        </div>
      </section>
    );
  }

  const renderReorderBar = (widget: WidgetConfig, index: number) => {
    if (!sortMode) return undefined;
    return (
      <div className="flex items-center gap-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          disabled={index === 0}
          onClick={() => onMoveWidget(widget.id, -1)}
          aria-label={`前移 ${widget.title}`}
          className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white/80 hover:bg-white/20 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          disabled={index === enabledWidgets.length - 1}
          onClick={() => onMoveWidget(widget.id, 1)}
          aria-label={`后移 ${widget.title}`}
          className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-white/80 hover:bg-white/20 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </motion.button>
      </div>
    );
  };

  const renderWidgetCard = (widget: WidgetConfig, index: number) => {
    const reorderBar = renderReorderBar(widget, index);

    switch (widget.id) {
      case 'todo-notes':
        return (
          <TodoNotesWidget
            key={widget.id}
            todos={todos}
            noteContent={noteContent}
            reorderBar={reorderBar}
            onToggleTodo={onToggleTodo}
            onAddTodo={onAddTodo}
            onDeleteTodo={onDeleteTodo}
            onClearDoneTodos={onClearDoneTodos}
            onUpdateNote={onUpdateNote}
          />
        );
      case 'weather':
        return (
          <WeatherWidget
            key={widget.id}
            weatherCity={weatherCity}
            weather={weather}
            weatherLoading={weatherLoading}
            reorderBar={reorderBar}
            onSelectCity={onSelectCity}
            onRefreshWeather={onRefreshWeather}
          />
        );
      case 'pomodoro':
        return <PomodoroWidget key={widget.id} pomodoro={pomodoro} reorderBar={reorderBar} />;
      case 'calendar':
        return <CalendarWidget key={widget.id} reorderBar={reorderBar} />;
      case 'quote':
        return (
          <QuoteWidget
            key={widget.id}
            quoteIndex={quoteIndex}
            customQuote={customQuote}
            reorderBar={reorderBar}
            onNextQuote={onNextQuote}
            onSaveCustomQuote={onSaveCustomQuote}
            onNotify={onNotify}
          />
        );
    }
  };

  const gridLayoutClass =
    enabledWidgets.length === 1
      ? 'grid-cols-1 max-w-xl'
      : enabledWidgets.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section aria-label="桌面组件网格" className="w-full">
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-white/68">
          <span className="font-medium text-white/90">桌面组件</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">已启用 {enabledWidgets.length} 项</span>
        </div>

        <div className="flex items-center gap-2">
          {enabledWidgets.length > 1 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setSortMode((prev) => !prev)}
              className={`flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                sortMode
                  ? 'bg-lime-400 font-medium text-slate-950'
                  : 'text-white/70 hover:bg-white/12 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>{sortMode ? '完成排序' : '调整顺序'}</span>
            </motion.button>
          )}
          <button
            type="button"
            onClick={onOpenWidgetSettings}
            className="flex h-7 items-center rounded-lg px-2.5 text-xs text-white/70 transition-colors hover:bg-white/12 hover:text-white cursor-pointer whitespace-nowrap"
          >
            组件开关
          </button>
        </div>
      </div>

      <div className={`grid gap-4 ${gridLayoutClass}`}>
        {enabledWidgets.map((widget, idx) => renderWidgetCard(widget, idx))}
      </div>
    </section>
  );
}
