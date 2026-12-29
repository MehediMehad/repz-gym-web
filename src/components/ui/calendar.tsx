'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { cn } from '@/lib/utils';

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-1', className)}
      classNames={{
        root: 'w-full',
        months: 'flex flex-col gap-4',
        month: 'flex flex-col gap-3',
        month_caption: 'flex items-center justify-center relative h-8',
        caption_label: 'text-sm font-semibold tracking-tight',
        nav: 'flex items-center justify-between absolute inset-x-0 top-0',
        button_previous:
          'inline-flex h-7 w-7 items-center justify-center rounded-md border bg-transparent text-muted-foreground transition hover:bg-accent hover:text-foreground',
        button_next:
          'inline-flex h-7 w-7 items-center justify-center rounded-md border bg-transparent text-muted-foreground transition hover:bg-accent hover:text-foreground',
        month_grid: 'w-full border-collapse',
        weekdays: 'grid grid-cols-7 mb-1',
        weekday: 'text-muted-foreground text-center text-[11px] font-medium py-1',
        week: 'grid grid-cols-7 mt-1',
        day: 'flex items-center justify-center p-0',
        day_button:
          'inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected:
          '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary/90 [&>button]:font-semibold',
        today: '[&>button]:border [&>button]:border-primary/50 [&>button]:text-primary',
        outside: '[&>button]:text-muted-foreground/40',
        disabled: '[&>button]:opacity-30 [&>button]:pointer-events-none',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, ...chevronProps }) =>
          orientation === 'left' ? (
            <ChevronLeft className="h-4 w-4" {...chevronProps} />
          ) : (
            <ChevronRight className="h-4 w-4" {...chevronProps} />
          ),
      }}
      {...props}
    />
  );
}

export { Calendar };
