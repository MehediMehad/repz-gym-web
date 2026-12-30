'use client';

import * as React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TimePicker } from '@/components/ui/time-picker';
import { scheduleApi } from '@/features/schedule/api';
import { getApiErrorMessage } from '@/lib/api';
import { DAYS_OF_WEEK, type DayOfWeek, type TrainerAvailabilityShift } from '@/types/schedule';

interface AvailabilityEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trainerId: string | null;
  trainerName: string;
  onSaved?: (summary: string | null) => void;
}

const DEFAULT_SHIFT: TrainerAvailabilityShift = {
  dayOfWeek: 'SATURDAY',
  startTime: '06:00',
  endTime: '14:00',
  slotMinutes: 60,
  maxPerSlot: 1,
  isActive: true,
};

export function AvailabilityEditorModal({
  open,
  onOpenChange,
  trainerId,
  trainerName,
  onSaved,
}: AvailabilityEditorModalProps) {
  const [shifts, setShifts] = React.useState<TrainerAvailabilityShift[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open || !trainerId) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await scheduleApi.getAvailability(trainerId);
        if (!active) return;
        setShifts(
          res.data.shifts.length > 0
            ? res.data.shifts.map((s) => ({
                dayOfWeek: s.dayOfWeek,
                startTime: s.startTime,
                endTime: s.endTime,
                slotMinutes: s.slotMinutes,
                maxPerSlot: s.maxPerSlot,
                isActive: s.isActive,
              }))
            : [{ ...DEFAULT_SHIFT }]
        );
      } catch (err) {
        if (!active) return;
        toast.error(getApiErrorMessage(err, 'Failed to load trainer schedule.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, trainerId]);

  function addShift() {
    setShifts((prev) => [...prev, { ...DEFAULT_SHIFT }]);
  }

  function removeShift(index: number) {
    setShifts((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateShift<K extends keyof TrainerAvailabilityShift>(
    index: number,
    key: K,
    value: TrainerAvailabilityShift[K]
  ) {
    setShifts((prev) => prev.map((s, idx) => (idx === index ? { ...s, [key]: value } : s)));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!trainerId) return;
    setSaving(true);
    try {
      const res = await scheduleApi.replaceAvailability(trainerId, shifts);
      toast.success('Trainer weekly schedule updated.');
      onSaved?.(res.data.scheduleSummary);
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save schedule.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Weekly Schedule — ${trainerName}`}
      description="Configure working days, start/end times, slot duration, and capacity."
      className="max-h-[90vh] max-w-3xl overflow-y-auto"
    >
      {loading ? (
        <p className="text-muted-foreground py-8 text-center text-sm">Loading schedule...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-3">
            {shifts.length === 0 ? (
              <p className="text-muted-foreground rounded-lg border border-dashed py-6 text-center text-sm">
                No shifts configured. Click &ldquo;Add Shift&rdquo; below to set availability.
              </p>
            ) : (
              shifts.map((shift, idx) => (
                <div
                  key={idx}
                  className="bg-muted/30 grid gap-3 rounded-lg border p-3.5 sm:grid-cols-12 sm:items-end"
                >
                  <div className="space-y-1.5 sm:col-span-3">
                    <Label>Day</Label>
                    <Select
                      value={shift.dayOfWeek}
                      onValueChange={(val) => updateShift(idx, 'dayOfWeek', val as DayOfWeek)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Day" />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.map((d) => (
                          <SelectItem key={d.value} value={d.value}>
                            {d.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Start</Label>
                    <TimePicker
                      value={shift.startTime}
                      onChange={(val) => updateShift(idx, 'startTime', val)}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>End</Label>
                    <TimePicker
                      value={shift.endTime}
                      onChange={(val) => updateShift(idx, 'endTime', val)}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Slot (min)</Label>
                    <Select
                      value={String(shift.slotMinutes)}
                      onValueChange={(val) => updateShift(idx, 'slotMinutes', Number(val))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="60" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30 min</SelectItem>
                        <SelectItem value="45">45 min</SelectItem>
                        <SelectItem value="60">60 min</SelectItem>
                        <SelectItem value="90">90 min</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Max/Slot</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={shift.maxPerSlot}
                      onChange={(e) =>
                        updateShift(idx, 'maxPerSlot', Math.max(1, Number(e.target.value) || 1))
                      }
                    />
                  </div>

                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove shift"
                      onClick={() => removeShift(idx)}
                    >
                      <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button type="button" variant="outline" onClick={addShift}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add Shift
            </Button>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Schedule'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}
