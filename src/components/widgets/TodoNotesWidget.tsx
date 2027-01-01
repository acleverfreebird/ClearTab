import { Check, Plus, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, ReactNode, useState } from 'react';
import { TodoItem } from '../../types/startpage';
import { SPRING_CRISP, TRANSITION_FAST } from '../../utils/motion';
import { WidgetCard } from './WidgetCard';

interface TodoNotesWidgetProps {
  todos: TodoItem[];
  noteContent: string;
  reorderBar?: ReactNode;
  onToggleTodo: (id: string) => void;
  onAddTodo: (text: string) => void;
  onDeleteTodo: (id: string) => void;
  onClearDoneTodos: () => void;
  onUpdateNote: (content: string) => void;
}

export function TodoNotesWidget({
  todos,
  noteContent,
  reorderBar,
  onToggleTodo,
  onAddTodo,
  onDeleteTodo,
  onClearDoneTodos,
  onUpdateNote,
}: TodoNotesWidgetProps) {
  const [todoTab, setTodoTab] = useState<'todo' | 'notes'>('todo');
  const [newTodoText, setNewTodoText] = useState('');

  const pendingTodoCount = todos.filter((t) => !t.done).length;
  const doneTodoCount = todos.length - pendingTodoCount;

  const handleTodoSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newTodoText.trim();
    if (!trimmed) return;
    onAddTodo(trimmed);
    setNewTodoText('');
  };

  return (
    <WidgetCard>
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
            {todoTab === 'todo' ? `${pendingTodoCount} 项待办` : `${noteContent.length} 字`}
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
    </WidgetCard>
  );
}
