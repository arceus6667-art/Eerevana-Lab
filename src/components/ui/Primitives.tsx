import React, { useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils.ts';
import { RESEARCH_STAGES, type ResearchStage } from '../../types/research.ts';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24B] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#0B1F4B] text-[#FAF9F5] hover:bg-[#132E6B] dark:bg-gradient-to-r dark:from-[#E6C776] dark:via-[#D4AE54] dark:to-[#B98D32] dark:text-[#061129] dark:border-[#DFBD69]/80 dark:hover:brightness-105 hover:-translate-y-0.5 border border-[#0B1F4B] shadow-[0_8px_20px_-8px_rgba(11,31,75,0.45)]',
        gold:
          'bg-gradient-to-r from-[#E6C776] via-[#D4AE54] to-[#B98D32] text-[#061129] text-btn-on-gold hover:brightness-105 hover:-translate-y-0.5 border border-[#DFBD69]/80 shadow-[0_10px_26px_-8px_rgba(201,162,75,0.55)] font-bold',
        ivory:
          'bg-[#FAF9F5] text-[#0B1F4B] hover:bg-white hover:-translate-y-0.5 border border-[#E5DFD0] shadow-[0_8px_22px_-8px_rgba(6,17,41,0.35)]',
        outline:
          'bg-white text-[#0B1F4B] border border-[#D9D1BF] hover:border-[#0B1F4B] hover:bg-[#FAF9F5] dark:bg-white/[0.04] dark:text-[#FAF9F5] dark:border-[#DFBD69]/35 dark:hover:bg-[#DFBD69]/12 hover:-translate-y-0.5 shadow-xs',
        outlineDark:
          'bg-white/[0.04] text-[#FAF9F5] border border-[#DFBD69]/35 hover:bg-[#DFBD69]/12 hover:border-[#DFBD69]/70 hover:-translate-y-0.5 backdrop-blur-sm',
        subtle:
          'bg-[#F3EFE6] text-[#0B1F4B] hover:bg-[#E8E1D1] dark:bg-[#132E6B]/60 dark:text-[#FAF9F5] border border-transparent',
        ghost:
          'bg-transparent text-[#475569] hover:text-[#0B1F4B] hover:bg-[#F3EFE6] dark:text-slate-300 dark:hover:text-[#FAF9F5] dark:hover:bg-white/10',
        danger:
          'bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-[#B91C1C] shadow-sm',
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
        'h-10 w-full rounded-xl border border-[#D9D1BF] bg-white px-3.5 text-sm text-[#0A1633] placeholder:text-slate-400 transition-all focus:border-[#1D4F91] focus:ring-2 focus:ring-[#C9A24B]/25 focus:outline-none disabled:bg-[#F3EFE6] disabled:text-slate-500',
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
        'min-h-[96px] w-full rounded-xl border border-[#D9D1BF] bg-white p-3.5 text-sm leading-relaxed text-[#0A1633] placeholder:text-slate-400 transition-all focus:border-[#1D4F91] focus:ring-2 focus:ring-[#C9A24B]/25 focus:outline-none',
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
        'h-10 w-full rounded-xl border border-[#D9D1BF] bg-white px-3 text-sm text-[#0A1633] transition-all focus:border-[#1D4F91] focus:ring-2 focus:ring-[#C9A24B]/25 focus:outline-none',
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
        'mb-1.5 block text-xs font-semibold text-[#1E293B]',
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
      className={cn('animate-pulse rounded-xl bg-[#EAE4D6]', className)}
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
        dark ? 'border-[#DFBD69]/20' : 'border-[#E5DFD0]',
      )}
    >
      <div className="max-w-2xl">
        <p
          className={cn(
            'font-mono text-xs font-medium uppercase tracking-[0.18em]',
            dark ? 'text-[#DFBD69]' : 'text-[#9A7426]',
          )}
        >
          {kicker}
        </p>
        <h2
          className={cn(
            'mt-2 font-editorial text-2xl font-semibold tracking-tight md:text-4xl [text-wrap:balance]',
            dark ? 'text-[#FAF9F5]' : 'text-[#0B1F4B]',
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'mt-3 text-sm leading-relaxed md:text-[15px]',
              dark ? 'text-slate-300' : 'text-[#475569]',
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
    <div className="surface-3d-light rounded-2xl border border-[#E5DFD0] px-6 py-10 md:px-10">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#9A7426]">
        {kicker}
      </p>
      <h3 className="mt-2 font-editorial text-xl font-semibold text-[#0B1F4B] md:text-2xl">
        {title}
      </h3>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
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
            ? 'border-[#DFBD69]/25 bg-[#07132D]'
            : 'border-[#E5DFD0] bg-[#F3EFE6]',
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
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#07132D] p-6 text-center text-slate-300 pattern-grid-dark">
            <img
              src="/eerevna-logo.png"
              alt="Eerevna Labs"
              className="h-20 w-20 object-contain opacity-90"
            />
            <span className="mt-3 font-mono text-xs text-[#DFBD69]/80">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption
          className={cn(
            'mt-2.5 font-editorial text-xs italic',
            dark ? 'text-slate-400' : 'text-slate-500',
          )}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function StageProgressBar({
  stage,
  compact = false,
}: {
  stage: ResearchStage;
  compact?: boolean;
}) {
  const activeIdx = Math.max(0, RESEARCH_STAGES.indexOf(stage));
  const pct = Math.round(((activeIdx + 1) / RESEARCH_STAGES.length) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-mono font-medium text-[#1D4F91]">
          Stage {activeIdx + 1}/7 · {stage}
        </span>
        {!compact && (
          <span className="font-mono text-[#9A7426] tabular-nums">{pct}%</span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={activeIdx + 1}
        aria-valuemin={1}
        aria-valuemax={RESEARCH_STAGES.length}
        aria-label={`Research stage ${activeIdx + 1} of 7: ${stage}`}
        className="flex h-1.5 w-full gap-1"
      >
        {RESEARCH_STAGES.map((label, idx) => (
          <span
            key={label}
            className={cn(
              'h-full flex-1 rounded-full transition-colors',
              idx < activeIdx
                ? 'bg-[#0B1F4B]'
                : idx === activeIdx
                  ? 'bg-gradient-to-r from-[#C9A24B] to-[#DFBD69]'
                  : 'bg-[#E5DFD0]',
            )}
          />
        ))}
      </div>
    </div>
  );
}
