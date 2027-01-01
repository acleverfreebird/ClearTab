import { Copy, Pencil, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useState } from 'react';
import { CURATED_QUOTES } from '../../data/defaults';
import { copyToClipboard } from '../../utils/browser';
import { EASE_FLUID } from '../../utils/motion';
import { WidgetCard } from './WidgetCard';

interface QuoteWidgetProps {
  quoteIndex: number;
  customQuote: string;
  reorderBar?: ReactNode;
  onNextQuote: () => void;
  onSaveCustomQuote: (quote: string) => void;
  onNotify: (msg: string) => void;
}

export function QuoteWidget({
  quoteIndex,
  customQuote,
  reorderBar,
  onNextQuote,
  onSaveCustomQuote,
  onNotify,
}: QuoteWidgetProps) {
  const [editingQuote, setEditingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState(customQuote);

  const activeQuote = customQuote.trim()
    ? { text: customQuote.trim(), author: '自定义' }
    : CURATED_QUOTES[quoteIndex % CURATED_QUOTES.length];

  const handleCopyQuote = async () => {
    const ok = await copyToClipboard(
      activeQuote.author ? `${activeQuote.text} —— ${activeQuote.author}` : activeQuote.text
    );
    onNotify(ok ? '已复制每日一言' : '复制失败，请手动选中复制');
  };

  return (
    <WidgetCard className="justify-between">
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
    </WidgetCard>
  );
}
