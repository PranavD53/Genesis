import React from 'react';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  padding?: 'none' | 'small' | 'medium' | 'large';
  onClick?: () => void;
}

/** A printed card: paper stock with a ruled ink edge. Clickable cards lift on an offset in ink. */
export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  className = '',
  hoverEffect = false,
  padding = 'medium',
  onClick
}) => {
  const paddingClasses = {
    none: 'p-0',
    small: 'p-4',
    medium: 'p-6',
    large: 'p-8 lg:p-10'
  };

  return (
    <div
      onClick={onClick}
      className={`relative rounded-2xl bg-surface border-[1.5px] border-ink/80 transition-[transform,box-shadow,border-color] duration-200 ${
        paddingClasses[padding]
      } ${hoverEffect ? 'cursor-pointer hover:-translate-x-px hover:-translate-y-px hover:border-ink hover:shadow-[4px_4px_0_0_rgb(var(--ink))]' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
