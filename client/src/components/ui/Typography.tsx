import React from 'react';
import { cn } from './Button';

interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
    variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'small';
    as?: React.ElementType;
}

export function Typography({ variant = 'body', className, as, children, ...props }: TypographyProps) {
  const Component = as || (variant.startsWith('h') ? variant : 'p') as React.ElementType;

  const variants = {
    h1: 'text-4xl font-extrabold tracking-tight',
    h2: 'text-3xl font-bold tracking-tight',
    h3: 'text-2xl font-bold',
    h4: 'text-xl font-bold',
    body: 'text-base',
    small: 'text-sm text-gray-500',
  };

  return (
    <Component
      className={cn(variants[variant], 'text-[var(--color-text)]', className)}
      {...props}
    >
      {children}
    </Component>
  );
}
