import React from 'react';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  padding?: 'none' | 'small' | 'medium' | 'large';
  onClick?: () => void;
}

/** A white sheet on the paper canvas: hairline border, barely-there shadow. */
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
      className={`relative rounded-xl bg-surface border border-ink/10 shadow-sm shadow-ink/5 transition-colors duration-200 ${
        paddingClasses[padding]
      } ${hoverEffect ? 'hover:border-brand/40 cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
