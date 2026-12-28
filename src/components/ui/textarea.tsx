import * as React from 'react';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'border-input bg-background/50 placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-primary/25 flex min-h-24 w-full rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed shadow-xs transition-[border-color,box-shadow] outline-none focus-visible:ring-[2px] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
