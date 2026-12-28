'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save, Smartphone, Store } from 'lucide-react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { GymSettingsRecord, PaymentSettingsRecord } from '@/types/public';

export default function AdminSettingsPage() {
  const [gym, setGym] = useState<GymSettingsRecord>({
    singletonKey: 'DEFAULT',
    name: 'Repz Gym',
    tagline: '',
    description: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapUrl: '',
    logoUrl: '',
    openHours: '6:00 AM - 10:30 PM',
  });
  const [payment, setPayment] = useState<PaymentSettingsRecord>({
    singletonKey: 'DEFAULT',
    bkashNumber: '',
    bkashLabel: 'Personal (Send Money)',
    nagadNumber: '',
    nagadLabel: 'Personal (Send Money)',
    instructionsBn: '',
    instructionsEn: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [savingGym, setSavingGym] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [gymRes, payRes] = await Promise.all([
          apiRequest<{ settings: GymSettingsRecord }>('/settings/gym'),
          apiRequest<{ settings: PaymentSettingsRecord }>('/settings/payment'),
        ]);
        if (!active) return;

        const g = gymRes.data.settings;
        setGym({
          singletonKey: 'DEFAULT',
          name: g.name ?? 'Repz Gym',
          tagline: g.tagline ?? '',
          description: g.description ?? '',
          phone: g.phone ?? '',
          whatsapp: g.whatsapp ?? '',
          email: g.email ?? '',
          address: g.address ?? '',
          mapUrl: g.mapUrl ?? '',
          logoUrl: g.logoUrl ?? '',
          openHours: g.openHours ?? '',
        });

        const p = payRes.data.settings;
        setPayment({
          singletonKey: 'DEFAULT',
          bkashNumber: p.bkashNumber ?? '',
          bkashLabel: p.bkashLabel ?? 'Personal (Send Money)',
          nagadNumber: p.nagadNumber ?? '',
          nagadLabel: p.nagadLabel ?? 'Personal (Send Money)',
          instructionsBn: p.instructionsBn ?? '',
          instructionsEn: p.instructionsEn ?? '',
        });
      } catch (err) {
        if (active) {
          setFeedback({
            type: 'error',
            text: err instanceof ApiClientError ? err.message : 'Failed to load settings.',
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  async function saveGymSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSavingGym(true);
    try {
      await apiRequest('/settings/gym', {
        method: 'PUT',
        body: {
          name: gym.name,
          tagline: gym.tagline || null,
          description: gym.description || null,
          phone: gym.phone || null,
          whatsapp: gym.whatsapp || null,
          email: gym.email || null,
          address: gym.address || null,
          mapUrl: gym.mapUrl || null,
          logoUrl: gym.logoUrl || null,
          openHours: gym.openHours || null,
        },
      });
      setFeedback({ type: 'ok', text: 'Gym website settings updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to save gym settings.',
      });
    } finally {
      setSavingGym(false);
    }
  }

  async function savePaymentSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSavingPayment(true);
    try {
      await apiRequest('/settings/payment', {
        method: 'PUT',
        body: {
          bkashNumber: payment.bkashNumber || null,
          bkashLabel: payment.bkashLabel || null,
          nagadNumber: payment.nagadNumber || null,
          nagadLabel: payment.nagadLabel || null,
          instructionsBn: payment.instructionsBn || null,
          instructionsEn: payment.instructionsEn || null,
        },
      });
      setFeedback({ type: 'ok', text: 'Personal bKash & Nagad settings updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to save payment settings.',
      });
    } finally {
      setSavingPayment(false);
    }
  }

  return (
    <RoleGuard allowedRoles={['OWNER']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gym &amp; Payment Settings</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Owner-only controls for your public website details and personal bKash/Nagad numbers.
          </p>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-destructive/40 bg-destructive/10 text-destructive'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="bg-card/60 h-96 animate-pulse rounded-xl border" />
            <div className="bg-card/60 h-96 animate-pulse rounded-xl border" />
          </div>
        ) : (
          <div className="grid w-full items-stretch gap-6 xl:grid-cols-2">
            <Card className="flex h-full flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Smartphone className="text-primary h-4 w-4" aria-hidden="true" />
                  Personal bKash &amp; Nagad Numbers
                </CardTitle>
                <CardDescription>
                  Shown on the public /join page so members can send money manually.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <form
                  onSubmit={(e) => void savePaymentSettings(e)}
                  className="flex flex-1 flex-col justify-between gap-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="bkash-num">bKash Number</Label>
                      <Input
                        id="bkash-num"
                        value={payment.bkashNumber ?? ''}
                        onChange={(e) => setPayment({ ...payment, bkashNumber: e.target.value })}
                        placeholder="017XXXXXXXX"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bkash-label">bKash Label</Label>
                      <Input
                        id="bkash-label"
                        value={payment.bkashLabel ?? ''}
                        onChange={(e) => setPayment({ ...payment, bkashLabel: e.target.value })}
                        placeholder="Personal (Send Money)"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nagad-num">Nagad Number</Label>
                      <Input
                        id="nagad-num"
                        value={payment.nagadNumber ?? ''}
                        onChange={(e) => setPayment({ ...payment, nagadNumber: e.target.value })}
                        placeholder="018XXXXXXXX"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nagad-label">Nagad Label</Label>
                      <Input
                        id="nagad-label"
                        value={payment.nagadLabel ?? ''}
                        onChange={(e) => setPayment({ ...payment, nagadLabel: e.target.value })}
                        placeholder="Personal (Send Money)"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pay-inst-bn">Instructions (Bengali)</Label>
                      <Textarea
                        id="pay-inst-bn"
                        value={payment.instructionsBn ?? ''}
                        onChange={(e) => setPayment({ ...payment, instructionsBn: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pay-inst-en">Instructions (English)</Label>
                      <Textarea
                        id="pay-inst-en"
                        value={payment.instructionsEn ?? ''}
                        onChange={(e) => setPayment({ ...payment, instructionsEn: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <Button type="submit" disabled={savingPayment}>
                      {savingPayment ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      Save Payment Settings
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="flex h-full flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Store className="text-primary h-4 w-4" aria-hidden="true" />
                  Public Gym Information
                </CardTitle>
                <CardDescription>Displayed on the Repz Gym homepage and footer.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <form
                  onSubmit={(e) => void saveGymSettings(e)}
                  className="flex flex-1 flex-col justify-between gap-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-name">Gym Name *</Label>
                      <Input
                        id="gym-name"
                        required
                        value={gym.name}
                        onChange={(e) => setGym({ ...gym, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-hours">Open Hours</Label>
                      <Input
                        id="gym-hours"
                        value={gym.openHours ?? ''}
                        onChange={(e) => setGym({ ...gym, openHours: e.target.value })}
                        placeholder="6:00 AM - 10:30 PM"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="gym-tagline">Tagline</Label>
                      <Input
                        id="gym-tagline"
                        value={gym.tagline ?? ''}
                        onChange={(e) => setGym({ ...gym, tagline: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="gym-desc">Description</Label>
                      <Textarea
                        id="gym-desc"
                        value={gym.description ?? ''}
                        onChange={(e) => setGym({ ...gym, description: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-phone">Phone</Label>
                      <Input
                        id="gym-phone"
                        value={gym.phone ?? ''}
                        onChange={(e) => setGym({ ...gym, phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-wa">WhatsApp Number</Label>
                      <Input
                        id="gym-wa"
                        value={gym.whatsapp ?? ''}
                        onChange={(e) => setGym({ ...gym, whatsapp: e.target.value })}
                        placeholder="+8801XXXXXXXXX"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-email">Email</Label>
                      <Input
                        id="gym-email"
                        type="email"
                        value={gym.email ?? ''}
                        onChange={(e) => setGym({ ...gym, email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gym-map">Google Maps URL (https://)</Label>
                      <Input
                        id="gym-map"
                        type="url"
                        value={gym.mapUrl ?? ''}
                        onChange={(e) => setGym({ ...gym, mapUrl: e.target.value })}
                        placeholder="https://maps.google.com/..."
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="gym-address">Address</Label>
                      <Input
                        id="gym-address"
                        value={gym.address ?? ''}
                        onChange={(e) => setGym({ ...gym, address: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <Button type="submit" disabled={savingGym}>
                      {savingGym ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      Save Gym Settings
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
