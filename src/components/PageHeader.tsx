import React from 'react';

interface PageHeaderProps {
  kicker: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  note?: string;
}

export function PageHeader({ kicker, title, description, actions, note }: PageHeaderProps) {
  return (
    <section className="cervi-gradient-mesh border-b border-[#102C46]/8">
      <div className="mx-auto max-w-[1280px] px-5 py-16 lg:px-8 lg:py-22">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">{kicker}</p>
          <h1 className="mt-3 font-display text-[clamp(2.1rem,4vw,3.35rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#102C46]">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#233746]/85 lg:text-[17px]">
            {description}
          </p>
          {actions && <div className="mt-8 flex flex-wrap items-center gap-3">{actions}</div>}
          {note && <p className="mt-6 text-xs font-medium text-[#233746]/65">{note}</p>}
        </div>
      </div>
    </section>
  );
}
