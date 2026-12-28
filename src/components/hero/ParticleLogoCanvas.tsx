import { useTheme } from '../../context/ThemeContext.tsx';
import { BRAND_ASSETS } from '../../lib/assets.ts';

/**
 * Clean static brand emblem showcase for Eerevna Labs.
 * Fast, lightweight, and mobile-friendly with zero WebGL or 3D animations.
 */
export function ParticleLogoCanvas() {
  const { isDark } = useTheme();

  return (
    <div
      className={
        isDark
          ? 'relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,rgba(29,79,145,0.35)_0%,rgba(6,17,41,0.98)_75%)] px-6 py-10 sm:py-12'
          : 'relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,rgba(201,162,75,0.14)_0%,rgba(243,239,230,0.75)_58%,rgba(255,255,255,0.98)_100%)] px-6 py-10 sm:py-12'
      }
    >
      <div
        aria-hidden="true"
        className={
          isDark
            ? 'pointer-events-none absolute h-52 w-52 rounded-full bg-[#DFBD69]/12 blur-3xl sm:h-64 sm:w-64'
            : 'pointer-events-none absolute h-52 w-52 rounded-full bg-[#1D4F91]/10 blur-3xl sm:h-64 sm:w-64'
        }
      />
      <img
        src={BRAND_ASSETS.logo}
        alt="Eerevna Labs Official Logo"
        className={
          isDark
            ? 'relative z-10 h-44 w-44 object-contain drop-shadow-[0_14px_28px_rgba(6,17,41,0.75)] sm:h-60 sm:w-60'
            : 'relative z-10 h-44 w-44 object-contain drop-shadow-[0_12px_22px_rgba(11,31,75,0.16)] sm:h-60 sm:w-60'
        }
      />
      <div className="relative z-10 mt-6 flex flex-col items-center text-center">
        <p
          className={
            isDark
              ? 'font-editorial text-lg font-semibold tracking-tight text-[#FAF9F5] sm:text-xl'
              : 'font-editorial text-lg font-semibold tracking-tight text-[#0B1F4B] sm:text-xl'
          }
        >
          Eerevna Labs
        </p>
        <p
          className={
            isDark
              ? 'mt-1 font-mono text-[10px] uppercase tracking-[0.24em] text-[#DFBD69]'
              : 'mt-1 font-mono text-[10px] uppercase tracking-[0.24em] text-[#9A7426]'
          }
        >
          eerevna.world
        </p>
      </div>
    </div>
  );
}
