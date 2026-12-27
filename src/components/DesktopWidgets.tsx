import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useMemo, useState } from 'react';
import { CURATED_QUOTES, PRESET_CITIES } from '../data/defaults';
import {
  TodoItem,
  WeatherCity,
  WeatherSnapshot,
  WidgetConfig,
  WidgetType,
} from '../types/startpage';
import { EASE_FLUID, SPRING_CRISP, TRANSITION_FAST } from '../utils/motion';
import { describeWeatherCode, searchWeatherCities } from '../utils/weather';
import { WeatherIcon } from './WeatherIcon';

interface DesktopWidgetsProps {
  widgets: WidgetConfig[];
  todos: TodoItem[];
  noteContent: string;
  weatherCity: WeatherCity;
  weather: WeatherSnapshot | null;
  weatherLoading: boolean;
  quoteIndex: number;
  customQuote: string;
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

const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'];

function formatForecastDay(dateStr: string, index: number): string {
  if (index === 0) return '今天';
  if (index === 1) return '明天';
  const parsed = new Date(`${dateStr}T00:00:00`);
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days[parsed.getDay()] ?? dateStr.slice(5);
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

  // Todo / Notes sub-tab
  const [todoTab, setTodoTab] = useState<'todo' | 'notes'>('todo');
  const [newTodoText, setNewTodoText] = useState('');

  // Weather city picker
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<WeatherCity[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);

  // Calendar view month
  const [calendarDate, setCalendarDate] = useState<Date>(() => new Date());

  // Quote custom editor
  const [editingQuote, setEditingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState(customQuote);

  const enabledWidgets = useMemo(() => widgets.filter((w) => w.enabled), [widgets]);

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

  const handleTodoSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newTodoText.trim();
    if (!trimmed) return;
    onAddTodo(trimmed);
    setNewTodoText('');
  };

  const handleCitySearch = async (event: FormEvent) => {
    event.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    const results = await searchWeatherCities(cityQuery);
    setCityResults(results);
    setSearchingCity(false);
  };

  const activeQuote = customQuote.trim()
    ? { text: customQuote.trim(), author: '自定义' }
    : CURATED_QUOTES[quoteIndex % CURATED_QUOTES.length];

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(
        activeQuote.author ? `${activeQuote.text} —— ${activeQuote.author}` : activeQuote.text
      );
      onNotify('已复制每日一言');
    } catch {
      onNotify('复制失败，请手动选中复制');
    }
  };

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

  const pendingTodoCount = todos.filter((t) => !t.done).length;
  const doneTodoCount = todos.length - pendingTodoCount;

  const renderWidgetCard = (widget: WidgetConfig, index: number) => {
    const reorderBar = sortMode ? (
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
    ) : null;

    const cardTransition = {
      layout: SPRING_CRISP,
    };

    if (widget.id === 'todo-notes') {
      return (
        <motion.article
          key={widget.id}
          layout="position"
          transition={cardTransition}
          className="flex flex-col rounded-[22px] border border-white/20 bg-white/14 p-5 text-white shadow-[0_12px_36px_rgba(2,6,23,0.16)] backdrop-blur-2xl transition-colors duration-200 hover:bg-white/18"
        >
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <div className="relative flex items-center gap-0.5 rounded-xl bg-white/8 p-0.5">
              {(
                [
                  { id: 'todo', label: '待办' },
                  { id: 'notes', label: '便签' },
                ] as const
              ).map((tab) => {
                const active = todoTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTodoTab(tab.id)}
                    className={`relative z-10 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active ? 'text-slate-900' : 'text-white/72 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="todo-notes-tab-bg"
                        transition={SPRING_CRISP}
                        className="absolute inset-0 -z-10 rounded-lg bg-white/95"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {reorderBar ?? (
              <span className="text-xs text-white/55 tabular-nums">
                {todoTab === 'todo'
                  ? `${pendingTodoCount} 项待办`
                  : `${noteContent.length} 字`}
              </span>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {todoTab === 'todo' ? (
              <motion.div
                key="tab-todo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={TRANSITION_FAST}
                className="flex flex-1 flex-col"
              >
                <form onSubmit={handleTodoSubmit} className="mb-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={newTodoText}
                    onChange={(e) => setNewTodoText(e.target.value)}
                    placeholder="记下一件待办事项，按回车添加"
                    className="h-9 flex-1 rounded-xl border border-white/14 bg-white/6 px-3 text-xs text-white placeholder:text-white/40 focus:border-lime-300/70 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="添加待办"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-lime-400 hover:text-slate-950 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>

                <div className="minimal-scroll max-h-44 flex-1 space-y-1 overflow-y-auto pr-1">
                  {todos.length === 0 ? (
                    <p className="py-8 text-center text-xs text-white/45">
                      暂无待办，享受片刻清闲
                    </p>
                  ) : (
                    <AnimatePresence initial={false}>
                      {todos.map((item) => (
                        <motion.div
                          key={item.id}
                          layout="position"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={TRANSITION_FAST}
                          className="group flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/7"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTodo(item.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors duration-150 ${
                                item.done
                                  ? 'border-lime-400 bg-lime-400 text-slate-950'
                                  : 'border-white/35 hover:border-lime-300'
                              }`}
                            >
                              {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={`truncate text-xs leading-relaxed transition-colors ${
                                item.done ? 'text-white/40 line-through' : 'text-white/90'
                              }`}
                            >
                              {item.text}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteTodo(item.id)}
                            aria-label="删除待办"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/40 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/10 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  )}
                </div>

                {doneTodoCount > 0 && (
                  <div className="mt-2.5 flex justify-end border-t border-white/10 pt-2">
                    <button
                      type="button"
                      onClick={onClearDoneTodos}
                      className="text-xs text-white/50 transition-colors hover:text-white/85 cursor-pointer"
                    >
                      清除 {doneTodoCount} 项已完成
                    </button>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="tab-notes"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={TRANSITION_FAST}
              >
                <textarea
                  value={noteContent}
                  onChange={(e) => onUpdateNote(e.target.value)}
                  placeholder="随手写下今日想法、会议摘要或临时片段，自动保存至本地…"
                  className="minimal-scroll h-52 w-full resize-none rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-white/90 placeholder:text-white/40 focus:border-lime-300/60 focus:outline-none"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.article>
      );
    }

    if (widget.id === 'weather') {
      const meta = weather ? describeWeatherCode(weather.weatherCode) : null;
      return (
        <motion.article
          key={widget.id}
          layout="position"
          transition={cardTransition}
          className="flex flex-col rounded-[22px] border border-white/20 bg-white/14 p-5 text-white shadow-[0_12px_36px_rgba(2,6,23,0.16)] backdrop-blur-2xl transition-colors duration-200 hover:bg-white/18"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCityPickerOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg py-0.5 text-sm font-medium text-white/95 transition-colors hover:text-lime-300 cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-lime-300" />
              <span>{weatherCity.name}</span>
              <span className="text-xs font-normal text-white/50">切换</span>
            </button>

            {reorderBar ?? (
              <button
                type="button"
                onClick={onRefreshWeather}
                aria-label="刷新实时天气"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {cityPickerOpen ? (
              <motion.div
                key="city-picker"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={TRANSITION_FAST}
                className="flex flex-1 flex-col"
              >
                <form onSubmit={handleCitySearch} className="mb-2.5 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="搜索城市名，如 广州 / London"
                    className="h-8 flex-1 rounded-lg border border-white/15 bg-white/8 px-2.5 text-xs text-white placeholder:text-white/45 focus:border-lime-300 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="搜索城市"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-slate-950 hover:bg-lime-300 cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCityPickerOpen(false)}
                    aria-label="关闭城市选择"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>

                {searchingCity ? (
                  <p className="py-4 text-center text-xs text-white/55">正在检索城市…</p>
                ) : cityResults.length > 0 ? (
                  <div className="minimal-scroll max-h-40 space-y-1 overflow-y-auto">
                    {cityResults.map((c) => (
                      <button
                        key={`${c.name}-${c.latitude}-${c.longitude}`}
                        type="button"
                        onClick={() => {
                          onSelectCity(c);
                          setCityPickerOpen(false);
                          setCityQuery('');
                          setCityResults([]);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-white/90 hover:bg-white/10 cursor-pointer"
                      >
                        <span>{c.name}</span>
                        <span className="text-white/45">
                          {[c.admin1, c.country].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    <p className="mb-2 text-xs text-white/50">常用城市</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {PRESET_CITIES.map((city) => (
                        <button
                          key={city.name}
                          type="button"
                          onClick={() => {
                            onSelectCity(city);
                            setCityPickerOpen(false);
                          }}
                          className={`rounded-lg py-1.5 text-xs transition-colors cursor-pointer ${
                            city.name === weatherCity.name
                              ? 'bg-lime-400 font-medium text-slate-950'
                              : 'bg-white/8 text-white/85 hover:bg-white/15'
                          }`}
                        >
                          {city.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : weather ? (
              <motion.div
                key={`weather-${weather.cityName}-${weather.fetchedAt}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex flex-1 flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display text-4xl font-light tabular-nums tracking-tight">
                      {weather.temperature}°
                    </span>
                    <span className="text-sm text-white/80">{meta?.label}</span>
                  </div>
                  <WeatherIcon
                    code={weather.weatherCode}
                    isDay={weather.isDay}
                    className="h-9 w-9 text-lime-200/90"
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/60 tabular-nums">
                  <span>体感 {weather.apparentTemperature}°</span>
                  <span aria-hidden="true">·</span>
                  <span>湿度 {weather.humidity}%</span>
                  <span aria-hidden="true">·</span>
                  <span>风速 {weather.windSpeed} km/h</span>
                  {weather.isFallback && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300/90">参考数据</span>
                    </>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  {weather.daily.map((day, i) => (
                    <div
                      key={day.date}
                      className="flex items-center justify-between text-xs text-white/80"
                    >
                      <span className="w-10 text-white/65">{formatForecastDay(day.date, i)}</span>
                      <div className="flex items-center gap-1.5 text-white/75">
                        <WeatherIcon code={day.weatherCode} className="h-3.5 w-3.5" />
                        <span>{describeWeatherCode(day.weatherCode).label}</span>
                      </div>
                      <span className="font-mono-num text-white/90">
                        {day.tempMin}° / {day.tempMax}°
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-1 items-center justify-center py-10 text-xs text-white/55">
                正在获取实时气象数据…
              </div>
            )}
          </AnimatePresence>
        </motion.article>
      );
    }

    if (widget.id === 'calendar') {
      const monthKey = `${calendarDate.getFullYear()}-${calendarDate.getMonth()}`;
      return (
        <motion.article
          key={widget.id}
          layout="position"
          transition={cardTransition}
          className="flex flex-col rounded-[22px] border border-white/20 bg-white/14 p-5 text-white shadow-[0_12px_36px_rgba(2,6,23,0.16)] backdrop-blur-2xl transition-colors duration-200 hover:bg-white/18"
        >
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
        </motion.article>
      );
    }

    // Quote widget
    return (
      <motion.article
        key={widget.id}
        layout="position"
        transition={cardTransition}
        className="flex flex-col justify-between rounded-[22px] border border-white/20 bg-white/14 p-5 text-white shadow-[0_12px_36px_rgba(2,6,23,0.16)] backdrop-blur-2xl transition-colors duration-200 hover:bg-white/18"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-white/95">每日一言</h3>
          {reorderBar ?? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setQuoteDraft(customQuote);
                  setEditingQuote((prev) => !prev);
                }}
                title="自定义一言"
                aria-label="自定义一言"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleCopyQuote()}
                title="复制句子"
                aria-label="复制句子"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onNextQuote}
                title="换一句"
                aria-label="换一句"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {editingQuote ? (
          <div className="flex flex-1 flex-col justify-between gap-3">
            <textarea
              value={quoteDraft}
              onChange={(e) => setQuoteDraft(e.target.value)}
              placeholder="写下专属于你的座右铭，留空则恢复每日随机精选…"
              className="h-28 w-full resize-none rounded-xl border border-white/15 bg-white/6 p-3 text-xs leading-relaxed text-white placeholder:text-white/40 focus:border-lime-300/70 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingQuote(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-white/65 hover:bg-white/10 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveCustomQuote(quoteDraft.trim());
                  setEditingQuote(false);
                  onNotify(quoteDraft.trim() ? '已更新专属一言' : '已恢复精选一言');
                }}
                className="rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-medium text-slate-950 hover:bg-lime-300 cursor-pointer"
              >
                保存
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-center py-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeQuote.text}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE_FLUID }}
              >
                <p className="text-[15px] leading-relaxed text-white/92">
                  「{activeQuote.text}」
                </p>
                <p className="mt-3 text-right text-xs text-white/55">
                  —— {activeQuote.author}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </motion.article>
    );
  };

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

      <div
        className={`grid gap-4 ${
          enabledWidgets.length === 1
            ? 'grid-cols-1 max-w-xl'
            : enabledWidgets.length === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {enabledWidgets.map((widget, idx) => renderWidgetCard(widget, idx))}
      </div>
    </section>
  );
}
