import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.tsx';
import { cn } from '../../lib/utils.ts';

export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to bright theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to bright theme' : 'Switch to dark theme'}
      className={cn(
        'inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer',
        isDark
          ? 'border-[#DFBD69]/35 bg-[#0B1F4B]/80 text-[#DFBD69] hover:bg-[#132E6B] hover:border-[#DFBD69]/65'
          : 'border-[#D9D1BF] bg-white text-[#0B1F4B] hover:bg-[#F3EFE6] hover:border-[#0B1F4B]/40 shadow-xs',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-[#DFBD69]" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-[#1D4F91]" />
      )}
      {showLabel && (
        <span className="hidden sm:inline">{isDark ? 'Bright' : 'Dark'}</span>
      )}
    </button>
  );
}
