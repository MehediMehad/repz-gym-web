'use client';

import * as React from 'react';
import { format, parse, isValid } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface MonthPickerProps {
  /** YYYY-MM formatted string or '' for all months */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MonthPicker({
  value,
  onChange,
  placeholder = 'All Months',
  className,
}: MonthPickerProps) {
  const [open, setOpen] = React.useState(false);

  const parsedDate = React.useMemo(() => {
    if (!value || !/^\d{4}-\d{2}$/.test(value)) return undefined;
    const parsed = parse(value, 'yyyy-MM', new Date());
    return isValid(parsed) ? parsed : undefined;
  }, [value]);

  const [viewYear, setViewYear] = React.useState<number>(() =>
    parsedDate ? parsedDate.getFullYear() : new Date().getFullYear()
  );

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && parsedDate) {
      setViewYear(parsedDate.getFullYear());
    }
    setOpen(nextOpen);
  }

  const selectedYear = parsedDate?.getFullYear();
  const selectedMonth = parsedDate?.getMonth();

  function selectMonth(monthIndex: number) {
    const formatted = `${viewYear}-${String(monthIndex + 1).padStart(2, '0')}`;
    onChange(formatted);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            'bg-background/60 h-10 w-auto min-w-[160px] justify-start gap-2 text-left font-normal',
            !parsedDate && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{parsedDate ? format(parsedDate, 'MMMM yyyy') : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        <div className="mb-3 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label="Previous year"
            onClick={() => setViewYear((y) => y - 1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="text-sm font-semibold">{viewYear}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label="Next year"
            onClick={() => setViewYear((y) => y + 1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {MONTHS.map((label, idx) => {
            const isSelected = selectedYear === viewYear && selectedMonth === idx;
            return (
              <Button
                key={label}
                type="button"
                size="sm"
                variant={isSelected ? 'default' : 'ghost'}
                className="h-8 text-xs font-medium"
                onClick={() => selectMonth(idx)}
              >
                {label}
              </Button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground text-xs"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
          >
            Clear
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary text-xs"
            onClick={() => {
              const now = new Date();
              setViewYear(now.getFullYear());
              onChange(format(now, 'yyyy-MM'));
              setOpen(false);
            }}
          >
            This Month
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
