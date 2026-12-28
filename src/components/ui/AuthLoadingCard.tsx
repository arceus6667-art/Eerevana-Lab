import React from 'react';
import { cn } from '../../lib/utils.ts';

export function AuthLoadingCard({
  title = 'Verifying your Eerevna account...',
  subtitle = 'Please wait while we verify your session and account records.',
  className,
}: {
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'w-full max-w-[460px] rounded-2xl border border-[#E5DFD0] bg-white px-7 py-9 shadow-sm sm:px-9 sm:py-10 dark:border-[#1B3A75] dark:bg-[#0B1F4B]',
        className,
      )}
    >
      <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#0B1F4B] sm:text-[28px] sm:leading-tight dark:text-[#FAF9F5]">
        {title}
      </h1>
      <div className="mt-4 flex items-center gap-3 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#CBD5E1] border-t-[#0B1F4B] dark:border-[#334155] dark:border-t-[#DFBD69]"
        />
        <p>{subtitle}</p>
      </div>
    </div>
  );
}
