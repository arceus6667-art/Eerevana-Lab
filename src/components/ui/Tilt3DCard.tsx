import React, { useRef, useState } from 'react';
import { cn } from '../../lib/utils.ts';

interface Tilt3DCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTilt?: number;
  glare?: boolean;
  dark?: boolean;
}

/**
 * Interactive 3D perspective card with smooth pointer-driven rotation
 * and subtle specular highlight sheen. Respects reduced-motion preferences.
 */
export function Tilt3DCard({
  children,
  className,
  maxTilt = 8,
  glare = true,
  dark = false,
  ...props
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState(
    'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
  );
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotY = (px - 0.5) * (maxTilt * 2);
    const rotX = (0.5 - py) * (maxTilt * 2);

    setTransform(
      `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.018, 1.018, 1.018)`,
    );
    setGlarePos({
      x: Math.round(px * 100),
      y: Math.round(py * 100),
      opacity: 1,
    });
  };

  const handlePointerLeave = () => {
    setTransform(
      'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    );
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform,
        transformStyle: 'preserve-3d',
        transition:
          glarePos.opacity === 1
            ? 'transform 90ms ease-out'
            : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={cn(
        'relative will-change-transform rounded-2xl',
        dark ? 'surface-3d-dark' : 'surface-3d-light border border-slate-200/90',
        className,
      )}
      {...props}
    >
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            opacity: glarePos.opacity,
            background: dark
              ? `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(34, 211, 238, 0.16), transparent 55%)`
              : `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(6, 182, 212, 0.12), transparent 55%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
