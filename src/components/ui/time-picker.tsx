'use client';

import * as React from 'react';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface TimePickerProps {
  /** 24-hour "HH:mm" string or "" when empty */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
const MINUTES = Array.from({ length: 60 }, (_, i) => i); // 0..59

function parse24To12(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    const now = new Date();
    const h = now.getHours();
    return {
      hour12: h % 12 === 0 ? 12 : h % 12,
      minute: now.getMinutes(),
      period: h >= 12 ? 'PM' : 'AM',
    };
  }
  const [hStr, mStr] = value.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  return {
    hour12: h % 12 === 0 ? 12 : h % 12,
    minute: m,
    period: h >= 12 ? 'PM' : 'AM',
  };
}

function format12To24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatDisplay(value: string): string | null {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const { hour12, minute, period } = parse24To12(value);
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export function TimePicker({
  value,
  onChange,
  placeholder = 'Select time',
  className,
}: TimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const { hour12, minute, period } = parse24To12(value);
  const display = formatDisplay(value);

  function update(nextHour = hour12, nextMinute = minute, nextPeriod = period) {
    onChange(format12To24(nextHour, nextMinute, nextPeriod));
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            'bg-background/60 h-10 w-full justify-between px-3.5 text-left font-mono text-sm font-normal',
            !display && 'text-muted-foreground font-sans',
            className
          )}
        >
          <span>{display ?? placeholder}</span>
          <Clock className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-3">
        <div className="grid grid-cols-3 gap-2">
          {/* Hour */}
          <div className="space-y-1">
            <p className="text-muted-foreground pb-1 text-center text-[10px] font-semibold uppercase">
              Hour
            </p>
            <div className="no-scrollbar max-h-48 space-y-0.5 overflow-y-auto">
              {HOURS_12.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => update(h, minute, period)}
                  className={cn(
                    'w-full rounded-md py-1.5 font-mono text-xs font-medium transition',
                    hour12 === h && display
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'hover:bg-accent text-foreground'
                  )}
                >
                  {String(h).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* Minute */}
          <div className="space-y-1">
            <p className="text-muted-foreground pb-1 text-center text-[10px] font-semibold uppercase">
              Min
            </p>
            <div className="no-scrollbar max-h-48 space-y-0.5 overflow-y-auto">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => update(hour12, m, period)}
                  className={cn(
                    'w-full rounded-md py-1.5 font-mono text-xs font-medium transition',
                    minute === m && display
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'hover:bg-accent text-foreground'
                  )}
                >
                  {String(m).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* AM / PM */}
          <div className="space-y-1">
            <p className="text-muted-foreground pb-1 text-center text-[10px] font-semibold uppercase">
              Period
            </p>
            <div className="space-y-1">
              {(['AM', 'PM'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => update(hour12, minute, p)}
                  className={cn(
                    'w-full rounded-md py-1.5 text-xs font-semibold transition',
                    period === p && display
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-accent text-foreground border'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const now = new Date();
              onChange(
                `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
              );
              setOpen(false);
            }}
          >
            Now
          </Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
