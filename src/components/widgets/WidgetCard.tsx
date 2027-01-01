import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { SPRING_CRISP } from '../../utils/motion';

interface WidgetCardProps {
  reorderBar?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const WIDGET_CARD_CLASS =
  'glass-widget flex h-full flex-col rounded-[22px] p-5 text-white transition-[background,box-shadow] duration-200';

export function WidgetCard({ className = '', children }: WidgetCardProps) {
  return (
    <motion.article
      layout="position"
      transition={{ layout: SPRING_CRISP }}
      className={`${WIDGET_CARD_CLASS} ${className}`}
    >
      {children}
    </motion.article>
  );
}
