import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '../types.ts';

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  if (items.length === 0) {
    return (
      <p className="text-sm text-[#233746]/70">
        Frequently asked questions will appear here once published.
      </p>
    );
  }

  return (
    <div className="divide-y divide-[#102C46]/10 border-y border-[#102C46]/10">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer group"
            >
              <span className="flex items-baseline gap-3.5 min-w-0">
                <span className="font-mono text-xs tabular-nums text-[#0E877F] shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-[16px] font-semibold text-[#102C46] group-hover:text-[#0E877F] transition-colors">
                  {item.question}
                </span>
              </span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#102C46]/55 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#13A89E]' : ''
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-6 pl-9 pr-4 text-[15px] leading-[1.7] text-[#233746]/85 max-w-3xl">
                    <p>{item.answer}</p>
                    <p className="mt-2 text-xs text-[#233746]/55">{item.category}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
