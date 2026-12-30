'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Clock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { scheduleApi } from '@/features/schedule/api';
import { getApiErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { BookableSlot } from '@/types/schedule';

interface SimpleOption {
  id: string;
  label: string;
}

interface SessionBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trainers: SimpleOption[];
  members?: SimpleOption[];
  defaultTrainerId?: string;
  onBooked?: () => void;
}

export function SessionBookingModal({
  open,
  onOpenChange,
  trainers,
  members,
  defaultTrainerId,
  onBooked,
}: SessionBookingModalProps) {
  const [trainerId, setTrainerId] = React.useState(defaultTrainerId ?? '');
  const [memberId, setMemberId] = React.useState('');
  const [sessionDate, setSessionDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [slots, setSlots] = React.useState<BookableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = React.useState<BookableSlot | null>(null);
  const [notes, setNotes] = React.useState('');
  const [loadingSlots, setLoadingSlots] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const effectiveTrainerId = trainerId || defaultTrainerId || trainers[0]?.id || '';
  const effectiveMemberId = memberId || members?.[0]?.id || '';

  React.useEffect(() => {
    if (!open || !effectiveTrainerId || !sessionDate) {
      return;
    }
    let active = true;
    (async () => {
      setLoadingSlots(true);
      setSelectedSlot(null);
      try {
        const res = await scheduleApi.getSlots(effectiveTrainerId, sessionDate);
        if (!active) return;
        setSlots(res.data.slots);
      } catch (err) {
        if (!active) return;
        setSlots([]);
        toast.error(getApiErrorMessage(err, 'Failed to load available slots.'));
      } finally {
        if (active) setLoadingSlots(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, effectiveTrainerId, sessionDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveTrainerId || !selectedSlot) {
      toast.error('Please select a trainer and an available time slot.');
      return;
    }
    if (members && !effectiveMemberId) {
      toast.error('Please select a member.');
      return;
    }

    setSubmitting(true);
    try {
      await scheduleApi.bookSession({
        trainerId: effectiveTrainerId,
        ...(members ? { memberId: effectiveMemberId } : {}),
        sessionDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        notes: notes.trim() || null,
      });
      toast.success('Training session booked successfully.');
      setSelectedSlot(null);
      setNotes('');
      onBooked?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to book session.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Book Training Session"
      description="Pick a date and available slot to schedule a personal training session."
      className="max-h-[90vh] max-w-2xl overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Trainer *</Label>
            <Select value={effectiveTrainerId} onValueChange={setTrainerId}>
              <SelectTrigger>
                <SelectValue placeholder="Select trainer..." />
              </SelectTrigger>
              <SelectContent>
                {trainers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Date *</Label>
            <DatePicker value={sessionDate} onChange={setSessionDate} className="w-full" />
          </div>

          {members && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Member *</Label>
              <Select value={effectiveMemberId} onValueChange={setMemberId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select member..." />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Available Time Slots *
          </Label>
          {loadingSlots ? (
            <p className="text-muted-foreground rounded-lg border border-dashed py-6 text-center text-xs">
              Loading slots...
            </p>
          ) : slots.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed py-6 text-center text-xs">
              No slots available on this date. Try another day.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {slots.map((slot) => {
                const disabled = slot.isFull || slot.isBookedByMe;
                const selected = selectedSlot?.startTime === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedSlot(slot)}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition',
                      selected
                        ? 'border-primary bg-primary/15 text-foreground font-semibold'
                        : 'hover:border-primary/60 hover:bg-muted/40',
                      disabled && 'cursor-not-allowed opacity-45'
                    )}
                  >
                    <span>{slot.label}</span>
                    <span className="text-muted-foreground text-[11px]">
                      {slot.isBookedByMe
                        ? 'Booked'
                        : slot.isFull
                          ? 'Full'
                          : `${slot.remainingCapacity} left`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="session-notes">Notes (optional)</Label>
          <Textarea
            id="session-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Training focus, goals, or any injury notes..."
            rows={2}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting || !selectedSlot}>
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
