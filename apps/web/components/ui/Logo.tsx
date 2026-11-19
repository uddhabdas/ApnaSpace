import React from 'react';
import Image from 'next/image';

interface LogoProps {
  /**
   * 'full': Icon + "ApnaSpace" text + "BETTER PG LIVING" tagline
   * 'icon': Icon mark only (house + bed + window)
   */
  variant?: 'full' | 'icon';
  /**
   * 'light': Dark text for white/light backgrounds (default)
   * 'dark': White text for dark/navy backgrounds (sidebars)
   */
  theme?: 'light' | 'dark';
  /**
   * Optional badge text to render alongside the logo (e.g., 'Owner', 'Admin', 'Resident')
   */
  badge?: string;
  className?: string;
  height?: number;
  priority?: boolean;
}

export function Logo({
  variant = 'full',
  theme = 'light',
  badge,
  className = '',
  height = 36,
  priority = true,
}: LogoProps) {
  // Approximate width from the cropped 960x245 ratio (~3.92) or 283x245 (~1.15)
  const width = variant === 'icon' ? Math.round(height * 1.15) : Math.round(height * 3.92);

  const src =
    variant === 'icon'
      ? '/logo-icon-transparent.png'
      : theme === 'dark'
      ? '/logo-white.png'
      : '/logo-transparent.png';

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <Image
        src={src}
        alt="ApnaSpace - Better PG Living"
        width={width}
        height={height}
        priority={priority}
        className="w-auto h-auto object-contain transition-transform group-hover:scale-[1.02]"
        style={{ maxHeight: height }}
      />
      {badge && (
        <span
          className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
            theme === 'dark'
              ? 'bg-blue-900/60 text-blue-300 border border-blue-700/50'
              : 'bg-blue-50 text-blue-700 border border-blue-200'
          }`}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

export default Logo;
