import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Classes extra (layout/espaçamento). Cor, borda, raio e sombra vêm do design system. */
  className?: string;
  /** Content of the card */
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className = '', children, ...rest }) => {
  const baseClasses =
    "bg-surface border border-default radius-md elev-xs overflow-hidden motion-all";
  return (
    <div className={`${baseClasses} ${className}`} {...rest}>
      {children}
    </div>
  );
};

export default Card;
