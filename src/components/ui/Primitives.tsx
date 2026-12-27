import React, { useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils.ts';
import { RESEARCH_STAGES, type ResearchStage } from '../../types/research.ts';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0891B2] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#0C1427] text-[#FAF9F6] hover:bg-[#14203B] border border-[#0C1427]',
        ivory:
          'bg-[#FAF9F6] text-[#060B18] hover:bg-[#F3F0E8] border border-[#FAF9F6]',
        outline:
          'bg-transparent text-[#0F172A] border border-[#D4CFC3] hover:bg-[#F3F0E8]',
        outlineDark:
          'bg-transparent text-[#FAF9F6] border border-[#2B3B60] hover:bg-[#14203B]',
        subtle:
          'bg-[#F3F0E8] text-[#0F172A] hover:bg-[#E6E2D8] border border-transparent',
        ghost: 'bg-transparent text-[#475569] hover:text-[#0F172A] hover:bg-[#F3F0E8]',
        danger:
          'bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-[#B91C1C]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-5 text-sm',
        lg: 'h-11 px-6 text-sm',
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
        'h-10 w-full border border-[#D4CFC3] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#0891B2] focus:outline-none disabled:bg-[#F3F0E8] disabled:text-[#64748B]',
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
        'min-h-[96px] w-full border border-[#D4CFC3] bg-white p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#0891B2] focus:outline-none',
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
        'h-10 w-full border border-[#D4CFC3] bg-white px-3 text-sm text-[#0F172A] transition-colors focus:border-[#0891B2] focus:outline-none',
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
        'mb-1.5 block text-xs font-medium text-[#334155]',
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
      className={cn('animate-pulse bg-[#EAE6DC]', className)}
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
    <div className="flex flex-col justify-between gap-6 border-b pb-6 md:flex-row md:items-end border-[#E2DFD7]/80">
      <div className="max-w-2xl">
        <p
          className={cn(
            'font-mono text-xs tracking-wider',
            dark ? 'text-[#38BDF8]' : 'text-[#5B4B8A]',
          )}
        >
          {kicker}
        </p>
        <h2
          className={cn(
            'mt-2 font-editorial text-2xl font-medium tracking-tight md:text-3xl [text-wrap:balance]',
            dark ? 'text-[#FAF9F6]' : 'text-[#060B18]',
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'mt-3 text-sm leading-relaxed md:text-[15px]',
              dark ? 'text-[#CBD5E1]' : 'text-[#475569]',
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
    <div className="border border-[#E2DFD7] bg-[#F7F5EF] px-6 py-10 md:px-10">
      <p className="font-mono text-xs text-[#5B4B8A]">{kicker}</p>
      <h3 className="mt-2 font-editorial text-xl font-medium text-[#060B18]">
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
          'relative w-full overflow-hidden border',
          dark
            ? 'border-[#1F2E52] bg-[#0C1427]'
            : 'border-[#E2DFD7] bg-[#F3F0E8]',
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
