import React from 'react';
import { clsx, ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ className, variant = 'primary', size = 'md', ...props }: ButtonProps) {
  const variants = {
    primary: 'bg-[var(--color-primary)] text-white hover:opacity-90 shadow-sm hover:shadow-md active:scale-95',
    secondary: 'bg-[var(--color-secondary)] text-white hover:opacity-90 shadow-sm hover:shadow-md active:scale-95',
    outline: 'border border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-indigo-50 dark:hover:bg-slate-800 active:scale-95',
    danger: 'bg-[var(--color-error)] text-white hover:opacity-90 shadow-sm hover:shadow-md active:scale-95',
    ghost: 'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-border)] active:scale-95',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      className={cn(
        'rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 dark:focus:ring-offset-slate-900',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
