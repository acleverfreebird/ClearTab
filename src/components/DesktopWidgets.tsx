import {
  ArrowLeft,
  ArrowRight,
  GripHorizontal,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  DragEvent,
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PomodoroState } from '../hooks/usePomodoro';
import {
  TodoItem,
  WeatherCity,
  WeatherSnapshot,
  WidgetConfig,
  WidgetLayoutMode,
  WidgetPosition,
  WidgetType,
} from '../types/startpage';
import { SPRING_CRISP } from '../utils/motion';
import { CalendarWidget } from './widgets/CalendarWidget';
import { PomodoroWidget } from './widgets/PomodoroWidget';
import { QuoteWidget } from './widgets/QuoteWidget';
import { TodoNotesWidget } from './widgets/TodoNotesWidget';
import { WeatherWidget } from './widgets/WeatherWidget';

interface DesktopWidgetsProps {
  widgets: WidgetConfig[];
  layoutMode: WidgetLayoutMode;
  dragEnabled: boolean;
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
  onReorderWidget: (sourceId: WidgetType, targetId: WidgetType) => void;
  onUpdateWidgetPosition: (id: WidgetType, pos: WidgetPosition) => void;
  onToggleWidgetSpan: (id: WidgetType) => void;
  onChangeLayoutMode: (mode: WidgetLayoutMode) => void;
  onToggleDragEnabled: () => void;
  onResetWidgetLayout: () => void;
  onOpenWidgetSettings: () => void;
  onNotify: (msg: string) => void;
}

interface ActiveFreeDrag {
  id: WidgetType;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  currentX: number;
  currentY: number;
  cardWidth: number;
}

const SNAP_STEP = 12;
const FREE_SINGLE_WIDTH = 298;
const FREE_DOUBLE_WIDTH = 612;

function snapToGrid(value: number): number {
  return Math.round(value / SNAP_STEP) * SNAP_STEP;
}

export function DesktopWidgets({
  widgets,
  layoutMode,
  dragEnabled,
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
  onReorderWidget,
  onUpdateWidgetPosition,
  onToggleWidgetSpan,
  onChangeLayoutMode,
  onToggleDragEnabled,
  onResetWidgetLayout,
  onOpenWidgetSettings,
  onNotify,
}: DesktopWidgetsProps) {
  const [draggingGridId, setDraggingGridId] = useState<WidgetType | null>(null);
  const [dragOverGridId, setDragOverGridId] = useState<WidgetType | null>(null);
  const [gridDragArmedId, setGridDragArmedId] = useState<WidgetType | null>(null);

  const [freeDrag, setFreeDrag] = useState<ActiveFreeDrag | null>(null);
  const [zOrder, setZOrder] = useState<WidgetType[]>([]);
  const [canvasWidth, setCanvasWidth] = useState<number>(940);
  const canvasRef = useRef<HTMLDivElement>(null);

  const enabledWidgets = useMemo(() => widgets.filter((w) => w.enabled), [widgets]);

  // Observe container width for accurate free-canvas clamping & narrow-screen fallback
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const updateWidth = () => setCanvasWidth(el.clientWidth || 940);
    updateWidth();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth);
      return () => window.removeEventListener('resize', updateWidth);
    }
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [layoutMode, enabledWidgets.length]);

  const bringToFront = (id: WidgetType) => {
    setZOrder((prev) => [...prev.filter((item) => item !== id), id]);
  };

  if (enabledWidgets.length === 0) {
    return (
      <section aria-label="桌面组件" className="w-full">
        <div className="glass-widget flex items-center justify-between rounded-[22px] border border-dashed border-white/25 px-5 py-4 text-sm text-white/80">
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

  const isFreeCanvasActive = layoutMode === 'free' && canvasWidth >= 660;

  const renderWidgetContent = (widget: WidgetConfig) => {
    switch (widget.id) {
      case 'todo-notes':
        return (
          <TodoNotesWidget
            todos={todos}
            noteContent={noteContent}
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
            weatherCity={weatherCity}
            weather={weather}
            weatherLoading={weatherLoading}
            onSelectCity={onSelectCity}
            onRefreshWeather={onRefreshWeather}
          />
        );
      case 'pomodoro':
        return <PomodoroWidget pomodoro={pomodoro} />;
      case 'calendar':
        return <CalendarWidget />;
      case 'quote':
        return (
          <QuoteWidget
            quoteIndex={quoteIndex}
            customQuote={customQuote}
            onNextQuote={onNextQuote}
            onSaveCustomQuote={onSaveCustomQuote}
            onNotify={onNotify}
          />
        );
    }
  };

  // HTML5 Drag handlers for Grid reordering
  const handleGridDragStart = (event: DragEvent<HTMLDivElement>, id: WidgetType) => {
    if (!dragEnabled) {
      event.preventDefault();
      return;
    }
    setDraggingGridId(id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  };

  const handleGridDragOver = (event: DragEvent<HTMLDivElement>, targetId: WidgetType) => {
    if (!dragEnabled || !draggingGridId || draggingGridId === targetId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverGridId !== targetId) {
      setDragOverGridId(targetId);
    }
  };

  const handleGridDrop = (event: DragEvent<HTMLDivElement>, targetId: WidgetType) => {
    event.preventDefault();
    const sourceId = (draggingGridId ?? event.dataTransfer.getData('text/plain')) as WidgetType;
    if (sourceId && sourceId !== targetId) {
      onReorderWidget(sourceId, targetId);
    }
    setDraggingGridId(null);
    setDragOverGridId(null);
    setGridDragArmedId(null);
  };

  const handleGridDragEnd = () => {
    setDraggingGridId(null);
    setDragOverGridId(null);
    setGridDragArmedId(null);
  };

  // Pointer Events handlers for Free Canvas positioning
  const handleFreePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    widget: WidgetConfig,
    cardWidth: number
  ) => {
    if (!dragEnabled || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    bringToFront(widget.id);

    const pos = widget.position ?? { x: 0, y: 0 };
    const maxX = Math.max(0, canvasWidth - cardWidth);
    const clampedOrigX = Math.min(maxX, Math.max(0, pos.x));
    const clampedOrigY = Math.max(0, pos.y);

    event.currentTarget.setPointerCapture(event.pointerId);
    setFreeDrag({
      id: widget.id,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: clampedOrigX,
      origY: clampedOrigY,
      currentX: clampedOrigX,
      currentY: clampedOrigY,
      cardWidth,
    });
  };

  const handleFreePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!freeDrag || event.pointerId !== freeDrag.pointerId) return;
    const dx = event.clientX - freeDrag.startClientX;
    const dy = event.clientY - freeDrag.startClientY;
    const maxX = Math.max(0, canvasWidth - freeDrag.cardWidth);
    const nextX = Math.min(maxX, Math.max(0, snapToGrid(freeDrag.origX + dx)));
    const nextY = Math.min(1800, Math.max(0, snapToGrid(freeDrag.origY + dy)));

    setFreeDrag((prev) => (prev ? { ...prev, currentX: nextX, currentY: nextY } : null));
  };

  const handleFreePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!freeDrag || event.pointerId !== freeDrag.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const { id, currentX, currentY, origX, origY } = freeDrag;
    setFreeDrag(null);
    if (currentX !== origX || currentY !== origY) {
      onUpdateWidgetPosition(id, { x: currentX, y: currentY });
    }
  };

  const gridLayoutClass =
    enabledWidgets.length === 1
      ? 'grid-cols-1 max-w-xl'
      : enabledWidgets.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  // Compute dynamic free-canvas height so dragged cards never clip into the footer
  const freeCanvasHeight = useMemo(() => {
    if (!isFreeCanvasActive) return 0;
    let maxY = 260;
    for (const w of enabledWidgets) {
      const y = freeDrag?.id === w.id ? freeDrag.currentY : (w.position?.y ?? 0);
      if (y > maxY) maxY = y;
    }
    return Math.max(620, maxY + 340);
  }, [isFreeCanvasActive, enabledWidgets, freeDrag]);

  return (
    <section aria-label="桌面组件区域" className="w-full">
      {/* Quiet, single-line control bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-white/68">
          <span className="font-medium text-white/92">桌面组件</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">已启用 {enabledWidgets.length} 项</span>
          {dragEnabled && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline text-white/55">
                {isFreeCanvasActive ? '按住卡片顶部横条可自由拖动摆放' : '按住卡片顶部横条可拖拽调整顺序'}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Layout Mode Segmented Control */}
          <div className="hidden md:flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5 backdrop-blur-md">
            {(
              [
                { id: 'grid', label: '网格', Icon: LayoutGrid },
                { id: 'free', label: '自由摆放', Icon: Move },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = layoutMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeLayoutMode(id)}
                  className={`flex h-6 items-center gap-1 rounded-md px-2 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white/92 font-medium text-slate-900 shadow-xs'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Lock / Unlock Drag Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onToggleDragEnabled}
            title={dragEnabled ? '锁定小组件位置，防止误拖' : '解锁小组件位置，允许拖拽移动'}
            className={`flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              dragEnabled
                ? 'bg-lime-400/90 font-medium text-slate-950 hover:bg-lime-300'
                : 'bg-white/10 text-white/75 hover:bg-white/16 hover:text-white'
            }`}
          >
            {dragEnabled ? <Move className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            <span>{dragEnabled ? '可移动' : '已锁定'}</span>
          </motion.button>

          {/* Reset layout button in Free Canvas mode */}
          {isFreeCanvasActive && (
            <button
              type="button"
              onClick={onResetWidgetLayout}
              title="重置所有小组件默认位置"
              className="flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-white/70 transition-colors hover:bg-white/12 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>重置位置</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWidgetSettings}
            className="flex h-7 items-center rounded-lg px-2.5 text-xs text-white/70 transition-colors hover:bg-white/12 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            组件设置
          </button>
        </div>
      </div>

      {/* Main Widget Stage */}
      <div ref={canvasRef} className="w-full">
        {isFreeCanvasActive ? (
          <div
            className="relative w-full rounded-[24px] transition-colors duration-200"
            style={{
              height: `${freeCanvasHeight}px`,
              backgroundImage: freeDrag
                ? 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)'
                : undefined,
              backgroundSize: freeDrag ? '24px 24px' : undefined,
            }}
          >
            {enabledWidgets.map((widget) => {
              const isDouble = widget.colSpan === 2;
              const cardWidth = Math.min(
                canvasWidth,
                isDouble ? FREE_DOUBLE_WIDTH : FREE_SINGLE_WIDTH
              );
              const isDraggingThis = freeDrag?.id === widget.id;
              const maxX = Math.max(0, canvasWidth - cardWidth);
              const x = isDraggingThis
                ? freeDrag.currentX
                : Math.min(maxX, Math.max(0, widget.position?.x ?? 0));
              const y = isDraggingThis ? freeDrag.currentY : Math.max(0, widget.position?.y ?? 0);
              const stackRank = zOrder.indexOf(widget.id);
              const zIndex = isDraggingThis ? 40 : stackRank >= 0 ? 10 + stackRank : 5;

              return (
                <div
                  key={widget.id}
                  onMouseDown={() => bringToFront(widget.id)}
                  style={{
                    width: `${cardWidth}px`,
                    transform: `translate3d(${x}px, ${y}px, 0)`,
                    zIndex,
                  }}
                  className={`group absolute left-0 top-0 will-change-transform ${
                    isDraggingThis
                      ? 'transition-none'
                      : 'transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]'
                  }`}
                >
                  {/* Floating Top Drag Bar */}
                  {dragEnabled && (
                    <div
                      onPointerDown={(e) => handleFreePointerDown(e, widget, cardWidth)}
                      onPointerMove={handleFreePointerMove}
                      onPointerUp={handleFreePointerEnd}
                      onPointerCancel={handleFreePointerEnd}
                      title="按住拖动以自由移动位置"
                      className={`absolute inset-x-4 top-0 z-20 flex h-5 items-center justify-center rounded-b-lg touch-none select-none transition-opacity duration-150 ${
                        isDraggingThis
                          ? 'cursor-grabbing opacity-100'
                          : 'cursor-grab opacity-45 group-hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                          isDraggingThis
                            ? 'bg-lime-400 font-medium text-slate-950 shadow-sm'
                            : 'bg-white/14 text-white/85 backdrop-blur-md'
                        }`}
                      >
                        <GripHorizontal className="h-3 w-3" />
                        {isDraggingThis && (
                          <span className="font-mono-num">
                            {x}, {y}
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {/* Quick Width Toggle on Hover when Unlocked */}
                  {dragEnabled && !isDraggingThis && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWidgetSpan(widget.id);
                      }}
                      title={isDouble ? '切换为标准宽度' : '切换为宽卡片'}
                      aria-label={isDouble ? '切换为标准宽度' : '切换为宽卡片'}
                      className="absolute right-2.5 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/45 text-white/80 opacity-0 backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 hover:bg-slate-950/70 hover:text-white cursor-pointer"
                    >
                      {isDouble ? (
                        <Minimize2 className="h-3 w-3" />
                      ) : (
                        <Maximize2 className="h-3 w-3" />
                      )}
                    </button>
                  )}

                  <div
                    className={`rounded-[22px] transition-shadow duration-150 ${
                      isDraggingThis
                        ? 'ring-2 ring-lime-400/85 shadow-[0_24px_60px_rgba(2,6,23,0.42)]'
                        : ''
                    }`}
                  >
                    {renderWidgetContent(widget)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`grid gap-4 ${gridLayoutClass}`}>
            {enabledWidgets.map((widget, idx) => {
              const isDragging = draggingGridId === widget.id;
              const isDragOver = dragOverGridId === widget.id && draggingGridId !== widget.id;
              const isDouble = widget.colSpan === 2;

              return (
                <motion.div
                  key={widget.id}
                  layout="position"
                  transition={{ layout: SPRING_CRISP }}
                  draggable={dragEnabled && gridDragArmedId === widget.id}
                  onDragStart={(e) =>
                    handleGridDragStart(e as unknown as DragEvent<HTMLDivElement>, widget.id)
                  }
                  onDragOver={(e) =>
                    handleGridDragOver(e as unknown as DragEvent<HTMLDivElement>, widget.id)
                  }
                  onDragLeave={() => {
                    if (dragOverGridId === widget.id) setDragOverGridId(null);
                  }}
                  onDrop={(e) =>
                    handleGridDrop(e as unknown as DragEvent<HTMLDivElement>, widget.id)
                  }
                  onDragEnd={handleGridDragEnd}
                  className={`group relative rounded-[22px] transition-[opacity,box-shadow] duration-150 ${
                    isDouble ? 'md:col-span-2' : ''
                  } ${isDragging ? 'opacity-45' : ''} ${
                    isDragOver ? 'ring-2 ring-lime-400/90' : ''
                  }`}
                >
                  {/* Top Drag Handle & Quick Position Controls when Unlocked */}
                  {dragEnabled && (
                    <div
                      onMouseDown={() => setGridDragArmedId(widget.id)}
                      onMouseUp={() => setGridDragArmedId(null)}
                      title="按住拖动到其他小组件上交换位置"
                      className="absolute inset-x-10 top-0 z-20 flex h-5 cursor-grab active:cursor-grabbing items-center justify-center opacity-35 transition-opacity duration-150 group-hover:opacity-100"
                    >
                      <span className="flex items-center gap-0.5 rounded-b-lg bg-white/14 px-2 py-0.5 text-white/85 backdrop-blur-md">
                        <GripHorizontal className="h-3 w-3" />
                      </span>
                    </div>
                  )}

                  {/* Quick Hover Reorder & Width Controls when Unlocked */}
                  {dragEnabled && (
                    <div className="absolute right-2.5 top-1.5 z-20 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveWidget(widget.id, -1)}
                        title={`前移 ${widget.title}`}
                        aria-label={`前移 ${widget.title}`}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/50 text-white/85 backdrop-blur-md hover:bg-slate-950/75 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === enabledWidgets.length - 1}
                        onClick={() => onMoveWidget(widget.id, 1)}
                        title={`后移 ${widget.title}`}
                        aria-label={`后移 ${widget.title}`}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/50 text-white/85 backdrop-blur-md hover:bg-slate-950/75 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWidgetSpan(widget.id)}
                        title={isDouble ? '恢复标准 1 列宽度' : '扩展为 2 列宽卡片'}
                        aria-label={isDouble ? '恢复标准宽度' : '扩展为宽卡片'}
                        className="hidden md:flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/50 text-white/85 backdrop-blur-md hover:bg-slate-950/75 hover:text-white cursor-pointer"
                      >
                        {isDouble ? (
                          <Minimize2 className="h-3 w-3" />
                        ) : (
                          <Maximize2 className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  )}

                  {renderWidgetContent(widget)}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
