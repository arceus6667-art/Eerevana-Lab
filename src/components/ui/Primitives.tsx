import React, { useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils.ts';
import { RESEARCH_STAGES, type ResearchStage } from '../../types/research.ts';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06B6D4] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#070B19] text-[#F8FAFC] hover:bg-[#111A36] hover:-translate-y-0.5 border border-[#070B19] shadow-[0_6px_18px_-6px_rgba(7,11,25,0.45)]',
        ivory:
          'bg-[#F8FAFC] text-[#050816] hover:bg-white hover:-translate-y-0.5 border border-white/80 shadow-[0_8px_24px_-8px_rgba(34,211,238,0.45)]',
        outline:
          'bg-white text-[#090D1A] border border-slate-300 hover:border-slate-900 hover:bg-slate-50 hover:-translate-y-0.5 shadow-xs',
        outlineDark:
          'bg-white/[0.04] text-[#F8FAFC] border border-white/20 hover:bg-white/10 hover:border-cyan-300/60 hover:-translate-y-0.5 backdrop-blur-sm',
        subtle:
          'bg-slate-100 text-[#090D1A] hover:bg-slate-200 border border-transparent',
        ghost: 'bg-transparent text-slate-600 hover:text-[#090D1A] hover:bg-slate-100',
        danger:
          'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-[#DC2626] shadow-sm',
      },
      size: {
        sm: 'h-9 px-4 text-xs',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#090D1A] placeholder:text-slate-400 transition-all focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'min-h-[96px] w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#090D1A] placeholder:text-slate-400 transition-all focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none',
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#090D1A] transition-all focus:border-[#06B6D4] focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none',
        className,
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        'mb-1.5 block text-xs font-semibold text-slate-700',
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-slate-200/80', className)}
    />
  );
}

export function SectionHeading({
  kicker,
  title,
  description,
  dark = false,
  action,
}: {
  kicker: string;
  title: string;
  description?: string;
  dark?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-6 border-b pb-6 md:flex-row md:items-end',
        dark ? 'border-white/10' : 'border-slate-200',
      )}
    >
      <div className="max-w-2xl">
        <p
          className={cn(
            'font-mono text-xs font-medium uppercase tracking-[0.18em]',
            dark ? 'text-[#22D3EE]' : 'text-[#0891B2]',
          )}
        >
          {kicker}
        </p>
        <h2
          className={cn(
            'mt-2 font-editorial text-2xl font-bold tracking-tight md:text-4xl [text-wrap:balance]',
            dark ? 'text-[#F8FAFC]' : 'text-[#050816]',
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'mt-3 text-sm leading-relaxed md:text-[15px]',
              dark ? 'text-slate-300' : 'text-slate-600',
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-3d-light rounded-2xl border border-slate-200/90 px-6 py-10 md:px-10">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#0891B2]">
        {kicker}
      </p>
      <h3 className="mt-2 font-editorial text-xl font-bold text-[#050816] md:text-2xl">
        {title}
      </h3>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function EditorialImage({
  src,
  alt,
  caption,
  aspectClass = 'aspect-[4/3]',
  dark = false,
}: {
  src: string;
  alt: string;
  caption?: string;
  aspectClass?: string;
  dark?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="w-full">
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-2xl border shadow-lg transition-transform duration-300 hover:scale-[1.01]',
          dark
            ? 'border-white/10 bg-[#0A1024]'
            : 'border-slate-200 bg-slate-100',
          aspectClass,
        )}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#0C1427] p-6 text-center text-[#CBD5E1] pattern-grid-dark">
            <svg
              viewBox="0 0 120 120"
              className="h-16 w-16 text-[#38BDF8]/70"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="60" cy="60" r="44" stroke="currentColor" strokeWidth="1" />
              <circle cx="60" cy="60" r="24" stroke="#7C6BA8" strokeWidth="1" />
              <line x1="16" y1="60" x2="104" y2="60" stroke="currentColor" strokeWidth="0.75" />
              <line x1="60" y1="16" x2="60" y2="104" stroke="currentColor" strokeWidth="0.75" />
            </svg>
            <span className="mt-3 font-mono text-xs text-[#94A3B8]">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption
          className={cn(
            'mt-2.5 font-editorial text-xs italic',
            dark ? 'text-[#94A3B8]' : 'text-[#64748B]',
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function StageProgressBar({ stage }: { stage: ResearchStage }) {
  const activeIdx = RESEARCH_STAGES.indexOf(stage);
  return (
    <div aria-label={`Research stage: ${stage}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono text-[#475569]">
          Stage {String(activeIdx + 1).padStart(2, '0')} / 07
        </span>
        <span className="font-medium text-[#060B18]">{stage}</span>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {RESEARCH_STAGES.map((s, idx) => (
          <div
            key={s}
            title={s}
            className={cn(
              'h-1.5 transition-colors',
              idx < activeIdx
                ? 'bg-[#0C1427]'
                : idx === activeIdx
                  ? 'bg-[#0891B2]'
                  : 'bg-[#E2DFD7]',
            )}
          />
        ))}
      </div>
    </div>
  );
}
