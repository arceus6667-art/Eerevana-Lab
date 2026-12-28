import React from 'react';
import { cn } from '../../lib/utils.ts';

interface Tilt3DCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTilt?: number;
  glare?: boolean;
  dark?: boolean;
}

/**
 * Clean, flat elevated card wrapper (all 3D tilt and glare animations removed)
 * optimized for smooth desktop and mobile performance.
 */
export function Tilt3DCard({
  children,
  className,
  dark = false,
  maxTilt: _maxTilt,
  glare: _glare,
  ...props
}: Tilt3DCardProps) {
  return (
    <div
      className={cn(
        'relative rounded-2xl transition-colors duration-200',
        dark
          ? 'surface-3d-dark'
          : 'surface-3d-light border border-[#E5DFD0]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
