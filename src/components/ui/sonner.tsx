'use client';

import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      richColors
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast: 'rounded-xl border border-border bg-card text-card-foreground shadow-xl',
          title: 'text-sm font-semibold',
          description: 'text-xs opacity-90',
        },
      }}
      {...props}
    />
  );
}
