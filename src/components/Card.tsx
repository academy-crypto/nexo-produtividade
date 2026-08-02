import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Additional Tailwind classes to extend the base card style */
  className?: string;
  /** Content of the card */
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ className = '', children, ...rest }) => {
  const baseClasses =
    "bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-xs transition-shadow";
  return (
    <div className={`${baseClasses} ${className}`} {...rest}>
      {children}
    </div>
  );
};

export default Card;
