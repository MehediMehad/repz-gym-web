'use client';

import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, Smartphone, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { env } from '@/config/env';
import type { ApiResponse } from '@/types/api';
import type {
  JoinSubmissionResult,
  PublicMembershipPlan,
  PublicPaymentMethods,
} from '@/types/public';

type PaymentOption = 'BKASH' | 'NAGAD' | 'PAY_AT_GYM';

const MAX_PROOF_BYTES = 3 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface JoinNowFormProps {
  plans: PublicMembershipPlan[];
  paymentMethods: PublicPaymentMethods;
  initialPlanSlug?: string;
}

export function JoinNowForm({ plans, paymentMethods, initialPlanSlug }: JoinNowFormProps) {
  const defaultPlan = useMemo(() => {
    if (initialPlanSlug) {
      const matched = plans.find((plan) => plan.slug === initialPlanSlug);
      if (matched) return matched.slug;
    }
    return plans[0]?.slug ?? '';
  }, [initialPlanSlug, plans]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [planSlug, setPlanSlug] = useState(defaultPlan);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>(() => {
    if (paymentMethods.bkash.available) return 'BKASH';
    if (paymentMethods.nagad.available) return 'NAGAD';
    return 'PAY_AT_GYM';
  });
  const [senderNumber, setSenderNumber] = useState('');
  const [amount, setAmount] = useState(() => {
    const selected = plans.find((p) => p.slug === defaultPlan);
    return selected ? String(selected.price) : '';
  });
  const [trxId, setTrxId] = useState('');
  const [note, setNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<JoinSubmissionResult | null>(null);

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.slug === planSlug) ?? null,
    [planSlug, plans]
  );

  const activeDigitalMethod =
    paymentOption === 'BKASH'
      ? paymentMethods.bkash
      : paymentOption === 'NAGAD'
        ? paymentMethods.nagad
        : null;

  function handlePlanChange(nextSlug: string) {
    setPlanSlug(nextSlug);
    const plan = plans.find((p) => p.slug === nextSlug);
    if (plan) {
      setAmount(String(plan.price));
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setProofFile(null);
      return;
    }

    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      setError('Only JPEG, PNG, or WebP screenshots are allowed.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_PROOF_BYTES) {
      setError('Payment screenshot must be 3 MB or smaller.');
      event.target.value = '';
      return;
    }

    setError(null);
    setProofFile(file);
  }

  async function copyNumber(label: string, value: string | null) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!planSlug) {
      setError('Please select a membership plan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName.trim());
      formData.append('phone', phone.trim());
      if (email.trim()) formData.append('email', email.trim());
      if (address.trim()) formData.append('address', address.trim());
      formData.append('planSlug', planSlug);
      formData.append('paymentOption', paymentOption);
      if (note.trim()) formData.append('note', note.trim());

      if (paymentOption === 'BKASH' || paymentOption === 'NAGAD') {
        formData.append('senderNumber', senderNumber.trim());
        formData.append('amount', amount.trim());
        formData.append('trxId', trxId.trim().toUpperCase());
        if (proofFile) {
          formData.append('proof', proofFile);
        }
      }

      const response = await fetch(`${env.apiBaseUrl}/public/join`, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' },
      });

      const json = (await response
        .json()
        .catch(() => null)) as ApiResponse<JoinSubmissionResult> | null;

      if (!response.ok || !json?.success) {
        setError(json?.message ?? 'Could not submit your registration. Please check all fields.');
        return;
      }

      setSubmitted(json.data);
    } catch {
      setError('Unable to reach the server. Please try again in a moment.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Card className="mx-auto max-w-2xl border-emerald-500/40 shadow-2xl">
        <CardHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">Registration Submitted!</CardTitle>
          <CardDescription>{submitted.nextStep}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-background/70 grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground text-xs">Member Code</p>
              <p className="font-mono text-base font-bold">{submitted.memberCode}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Status</p>
              <Badge variant="warning" className="mt-1">
                {submitted.payment?.verificationStatus ?? submitted.memberStatus}
              </Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Name</p>
              <p className="font-medium">{submitted.fullName}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Selected Plan</p>
              <p className="font-medium">
                {submitted.planName} — ৳{submitted.planPrice.toLocaleString('en-BD')} (
                {submitted.durationDays} days)
              </p>
            </div>
            {submitted.payment && (
              <>
                <div>
                  <p className="text-muted-foreground text-xs">Submitted Payment</p>
                  <p className="font-medium">
                    {submitted.payment.method} • ৳{submitted.payment.amount.toLocaleString('en-BD')}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">TrxID</p>
                  <p className="font-mono font-medium">{submitted.payment.trxId}</p>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/">Back to Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/login">Member Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-5"
    >
      <div className="space-y-6 lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Member Details</CardTitle>
            <CardDescription>Tell us who is joining Repz Gym.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border p-3 text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="join-name">Full Name *</Label>
                <Input
                  id="join-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Md. Rahim Uddin"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="join-phone">Mobile Number *</Label>
                <Input
                  id="join-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="join-email">Email (optional)</Label>
                <Input
                  id="join-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahim@example.com"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="join-address">Address (optional)</Label>
                <Input
                  id="join-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Mirpur-10, Dhaka"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="join-plan">Membership Plan *</Label>
                <Select
                  value={planSlug}
                  onValueChange={handlePlanChange}
                  disabled={plans.length === 0}
                >
                  <SelectTrigger id="join-plan">
                    <SelectValue placeholder="Select a membership plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.slug}>
                        {plan.name} — ৳{plan.price.toLocaleString('en-BD')} ({plan.durationDays}{' '}
                        days)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="text-primary h-5 w-5" aria-hidden="true" />
              Payment Method (Manual Send Money)
            </CardTitle>
            <CardDescription>{paymentMethods.instructionsEn}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {(['BKASH', 'NAGAD', 'PAY_AT_GYM'] as PaymentOption[]).map((option) => {
                const isDisabled =
                  (option === 'BKASH' && !paymentMethods.bkash.available) ||
                  (option === 'NAGAD' && !paymentMethods.nagad.available);
                const isSelected = paymentOption === option;
                const label =
                  option === 'BKASH' ? 'bKash' : option === 'NAGAD' ? 'Nagad' : 'Pay at Gym';

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setPaymentOption(option)}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                      isSelected
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'hover:bg-accent text-foreground'
                    } disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    {label}
                    {isDisabled && <span className="block text-[10px]">Unavailable</span>}
                  </button>
                );
              })}
            </div>

            {activeDigitalMethod?.number && (
              <div className="bg-background/70 space-y-2 rounded-xl border p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-muted-foreground text-xs">{activeDigitalMethod.label}</p>
                    <p className="font-mono text-lg font-bold tracking-wide">
                      {activeDigitalMethod.number}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void copyNumber(paymentOption, activeDigitalMethod.number)}
                  >
                    {copiedKey === paymentOption ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {paymentMethods.instructionsBn}
                </p>
              </div>
            )}

            {(paymentOption === 'BKASH' || paymentOption === 'NAGAD') && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="join-sender">
                    Sender {paymentOption === 'BKASH' ? 'bKash' : 'Nagad'} Number *
                  </Label>
                  <Input
                    id="join-sender"
                    type="tel"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="017XXXXXXXX"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="join-amount">Amount Paid (৳) *</Label>
                  <Input
                    id="join-amount"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="1000"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="join-trx">Transaction ID (TrxID) *</Label>
                  <Input
                    id="join-trx"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                    placeholder="e.g. BL74K92MPX"
                    className="font-mono uppercase"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="join-proof" className="flex items-center gap-1.5">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Payment Screenshot (optional, JPEG/PNG/WebP, max 3 MB)
                  </Label>
                  <Input
                    id="join-proof"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                  />
                  {proofFile && (
                    <p className="text-muted-foreground text-xs">
                      Selected: {proofFile.name} ({Math.round(proofFile.size / 1024)} KB)
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="join-note">Note (optional)</Label>
              <Textarea
                id="join-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Preferred workout timing or any message for our desk..."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
            <CardDescription>Manual verification before activation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedPlan ? (
              <div className="bg-background/70 space-y-2 rounded-xl border p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{selectedPlan.name}</span>
                  <Badge variant="secondary">{selectedPlan.durationDays} days</Badge>
                </div>
                <p className="text-2xl font-bold">৳{selectedPlan.price.toLocaleString('en-BD')}</p>
                {selectedPlan.description && (
                  <p className="text-muted-foreground text-xs">{selectedPlan.description}</p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No plan selected yet.</p>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isSubmitting || plans.length === 0}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : paymentOption === 'PAY_AT_GYM' ? (
                'Register & Pay at Gym'
              ) : (
                'Submit Registration & Payment'
              )}
            </Button>

            <p className="text-muted-foreground text-center text-xs">
              Payment screenshots are stored privately and visible only to the Repz Gym admin.
            </p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
