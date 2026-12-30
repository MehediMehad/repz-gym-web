'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { progressApi } from '@/features/progress/api';
import { getApiErrorMessage } from '@/lib/api';

interface LogProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultHeightCm?: number | null;
  onSaved?: () => void;
}

export function LogProgressModal({
  open,
  onOpenChange,
  defaultHeightCm,
  onSaved,
}: LogProgressModalProps) {
  const [recordedAt, setRecordedAt] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [weightKg, setWeightKg] = React.useState('');
  const [heightCm, setHeightCm] = React.useState('');
  const [bodyFatPct, setBodyFatPct] = React.useState('');
  const [chestCm, setChestCm] = React.useState('');
  const [waistCm, setWaistCm] = React.useState('');
  const [armCm, setArmCm] = React.useState('');
  const [note, setNote] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const effectiveHeight = heightCm || (defaultHeightCm != null ? String(defaultHeightCm) : '');

  const previewBmi = React.useMemo(() => {
    const w = Number(weightKg);
    const h = Number(effectiveHeight);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 20 || h < 100) return null;
    const hm = h / 100;
    return Math.round((w / (hm * hm)) * 10) / 10;
  }, [weightKg, effectiveHeight]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const w = Number(weightKg);
    if (!Number.isFinite(w) || w < 20 || w > 300) {
      toast.error('Enter a valid weight between 20 and 300 kg.');
      return;
    }

    setSaving(true);
    try {
      await progressApi.create({
        recordedAt,
        weightKg: w,
        heightCm: effectiveHeight.trim() ? Number(effectiveHeight) : null,
        bodyFatPct: bodyFatPct.trim() ? Number(bodyFatPct) : null,
        chestCm: chestCm.trim() ? Number(chestCm) : null,
        waistCm: waistCm.trim() ? Number(waistCm) : null,
        armCm: armCm.trim() ? Number(armCm) : null,
        note: note.trim() || null,
      });
      toast.success('Body progress logged.');
      setWeightKg('');
      setBodyFatPct('');
      setChestCm('');
      setWaistCm('');
      setArmCm('');
      setNote('');
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save progress.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log Body Progress"
      description="Record your weight and measurements. BMI is calculated automatically on the server."
      className="max-h-[90vh] max-w-xl overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Date *</Label>
            <DatePicker value={recordedAt} onChange={setRecordedAt} className="w-full" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-weight">Weight (kg) *</Label>
            <Input
              id="bp-weight"
              type="number"
              step="0.1"
              min={20}
              max={300}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="72.5"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-height">Height (cm)</Label>
            <Input
              id="bp-height"
              type="number"
              step="0.1"
              min={100}
              max={250}
              value={effectiveHeight}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="175"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-fat">Body Fat (%)</Label>
            <Input
              id="bp-fat"
              type="number"
              step="0.1"
              min={3}
              max={70}
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
              placeholder="16.5"
            />
          </div>
        </div>

        {previewBmi !== null && (
          <div className="border-primary/30 bg-primary/10 rounded-lg border px-3.5 py-2 text-xs">
            Estimated BMI: <span className="text-primary font-bold">{previewBmi}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="bp-chest">Chest (cm)</Label>
            <Input
              id="bp-chest"
              type="number"
              step="0.1"
              min={30}
              max={200}
              value={chestCm}
              onChange={(e) => setChestCm(e.target.value)}
              placeholder="98"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-waist">Waist (cm)</Label>
            <Input
              id="bp-waist"
              type="number"
              step="0.1"
              min={30}
              max={200}
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              placeholder="82"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bp-arm">Arm (cm)</Label>
            <Input
              id="bp-arm"
              type="number"
              step="0.1"
              min={10}
              max={80}
              value={armCm}
              onChange={(e) => setArmCm(e.target.value)}
              placeholder="35"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="bp-note">Note (optional)</Label>
          <Textarea
            id="bp-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Morning weigh-in, feeling stronger..."
            rows={2}
            maxLength={300}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Progress'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
