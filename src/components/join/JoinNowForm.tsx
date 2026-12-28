'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { env } from '@/config/env';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type {
  JoinSubmissionResult,
  PublicMembershipPlan,
  PublicPaymentMethods,
} from '@/types/public';

type PaymentOption = 'BKASH' | 'NAGAD' | 'PAY_AT_GYM';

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

  function handlePlanSelect(plan: PublicMembershipPlan) {
    setPlanSlug(plan.slug);
    setAmount(String(plan.price));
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
      const payload: Record<string, unknown> = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        planSlug,
        paymentOption,
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      };

      if (paymentOption === 'BKASH' || paymentOption === 'NAGAD') {
        payload.senderNumber = senderNumber.trim();
        payload.amount = Number(amount);
        payload.trxId = trxId.trim().toUpperCase();
      }

      const response = await fetch(`${env.apiBaseUrl}/public/join`, {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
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
      <Card className="border-primary/40 mx-auto max-w-2xl shadow-2xl">
        <CardHeader>
          <div className="bg-primary/15 text-primary ring-primary/30 mb-2 flex h-12 w-12 items-center justify-center rounded-full ring-1">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">Registration Submitted!</CardTitle>
          <CardDescription>{submitted.nextStep}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="bg-background/70 grid gap-4 rounded-xl border p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground text-xs">Member Code</p>
              <p className="font-mono text-lg font-bold tracking-wide">{submitted.memberCode}</p>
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
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-8">
      {/* Step 1: Visual Membership Plan Selection */}
      <section aria-labelledby="step-plan-heading" className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="bg-primary/15 text-primary ring-primary/30 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ring-1">
            01
          </span>
          <div>
            <h2 id="step-plan-heading" className="text-lg font-semibold tracking-tight">
              Select Your Membership Plan
            </h2>
            <p className="text-muted-foreground text-xs">
              Click a plan below to continue with your registration.
            </p>
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="bg-card/50 text-muted-foreground rounded-xl border p-6 text-center text-sm">
            No public membership plans are available right now. Please contact the Repz Gym desk.
          </div>
        ) : (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan, index) => {
              const isSelected = plan.slug === planSlug;
              const isPopular = plan.slug === 'standard-quarterly' || index === 1;
              const perMonth = Math.round((plan.price / plan.durationDays) * 30);

              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => handlePlanSelect(plan)}
                  aria-pressed={isSelected}
                  className={cn(
                    'group relative flex h-full flex-col rounded-2xl border p-5 text-left transition-all outline-none',
                    isSelected
                      ? 'border-primary bg-primary/[0.08] ring-primary/40 shadow-lg ring-1'
                      : 'bg-card/60 hover:border-primary/40 hover:bg-card'
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-bold tracking-tight">{plan.name}</span>
                    {isSelected ? (
                      <span className="bg-primary text-primary-foreground inline-flex h-5 w-5 items-center justify-center rounded-full">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : isPopular ? (
                      <Badge variant="brand" className="gap-1">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Popular
                      </Badge>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tracking-tight">
                      ৳{plan.price.toLocaleString('en-BD')}
                    </span>
                    <span className="text-muted-foreground text-xs">/ {plan.durationDays}d</span>
                  </div>

                  {plan.durationDays > 35 && (
                    <p className="text-primary mt-1 text-xs font-medium">
                      ~৳{perMonth.toLocaleString('en-BD')} / month
                    </p>
                  )}

                  {plan.description && (
                    <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                      {plan.description}
                    </p>
                  )}

                  {plan.benefits.length > 0 && (
                    <ul className="mt-4 flex-1 space-y-1.5 border-t pt-3 text-xs">
                      {plan.benefits.slice(0, 4).map((benefit) => (
                        <li key={benefit} className="text-foreground/90 flex items-start gap-2">
                          <Check
                            className="text-primary mt-0.5 h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 pt-2">
                    <span
                      className={cn(
                        'inline-flex w-full items-center justify-center rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground group-hover:bg-primary/20 group-hover:text-primary'
                      )}
                    >
                      {isSelected ? 'Selected Plan' : 'Choose Plan'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Steps 2 & 3 + Sticky Summary */}
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {error && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2.5 rounded-xl border p-4 text-sm font-medium"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 2: Member Details */}
          <Card className="bg-card/70">
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="bg-primary/15 text-primary ring-primary/30 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1">
                  02
                </span>
                <div>
                  <CardTitle className="text-lg">Member Details</CardTitle>
                  <CardDescription>
                    Your email and WhatsApp number will be used for your Member Portal &amp;
                    confirmations.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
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
                <Label htmlFor="join-phone">Mobile / WhatsApp Number *</Label>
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
                <Label htmlFor="join-email">Email Address *</Label>
                <Input
                  id="join-email"
                  type="email"
                  required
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
            </CardContent>
          </Card>

          {/* Step 3: Payment */}
          <Card className="bg-card/70">
            <CardHeader>
              <div className="flex items-center gap-3">
                <span className="bg-primary/15 text-primary ring-primary/30 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1">
                  03
                </span>
                <div>
                  <CardTitle className="text-lg">Payment Method</CardTitle>
                  <CardDescription>{paymentMethods.instructionsEn}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                {(['BKASH', 'NAGAD', 'PAY_AT_GYM'] as PaymentOption[]).map((option) => {
                  const isDisabled =
                    (option === 'BKASH' && !paymentMethods.bkash.available) ||
                    (option === 'NAGAD' && !paymentMethods.nagad.available);
                  const isSelected = paymentOption === option;
                  const title =
                    option === 'BKASH' ? 'bKash' : option === 'NAGAD' ? 'Nagad' : 'Pay at Gym';
                  const sub = option === 'PAY_AT_GYM' ? 'Cash at desk' : 'Personal Send Money';
                  const Icon = option === 'PAY_AT_GYM' ? Banknote : Smartphone;

                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setPaymentOption(option)}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition',
                        isSelected
                          ? 'border-primary bg-primary/[0.08] ring-primary/30 ring-1'
                          : 'bg-background/40 hover:border-primary/40 hover:bg-accent/50',
                        'disabled:cursor-not-allowed disabled:opacity-45'
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          <Icon
                            className={cn(
                              'h-4 w-4',
                              isSelected ? 'text-primary' : 'text-muted-foreground'
                            )}
                            aria-hidden="true"
                          />
                          {title}
                        </span>
                        {isSelected && (
                          <span className="bg-primary h-2 w-2 rounded-full" aria-hidden="true" />
                        )}
                      </div>
                      <span className="text-muted-foreground text-[11px]">
                        {isDisabled ? 'Currently unavailable' : sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeDigitalMethod?.number && (
                <div className="bg-background/70 border-primary/25 space-y-2.5 rounded-xl border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-muted-foreground text-xs">{activeDigitalMethod.label}</p>
                      <p className="font-mono text-xl font-bold tracking-wider">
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
                          Copy Number
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-muted-foreground border-t pt-2.5 text-xs leading-relaxed">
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

        {/* Sticky Order Summary */}
        <div className="lg:sticky lg:top-24 lg:col-span-2">
          <Card className="border-primary/25 bg-card/80 shadow-xl">
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-lg">Order Summary</CardTitle>
              <CardDescription>Review your selected plan before submitting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-5">
              {selectedPlan ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-bold">{selectedPlan.name} Plan</p>
                      <p className="text-muted-foreground text-xs">
                        {selectedPlan.durationDays} days full access
                      </p>
                    </div>
                    <Badge variant="brand">{selectedPlan.durationType.replace('_', ' ')}</Badge>
                  </div>

                  {selectedPlan.benefits.length > 0 && (
                    <ul className="space-y-1.5 border-y py-3 text-xs">
                      {selectedPlan.benefits.map((benefit) => (
                        <li key={benefit} className="text-foreground/90 flex items-center gap-2">
                          <Check className="text-primary h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Payment Method</span>
                      <span className="font-medium">
                        {paymentOption === 'PAY_AT_GYM' ? 'Pay at Gym Desk' : paymentOption}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-2">
                      <span className="font-semibold">Total Payable</span>
                      <span className="text-primary text-2xl font-extrabold">
                        ৳{selectedPlan.price.toLocaleString('en-BD')}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Select a membership plan above.</p>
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

              <div className="text-muted-foreground flex items-start gap-2 rounded-lg border p-3 text-xs">
                <ShieldCheck className="text-primary mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Your membership activates right after the Repz Gym admin verifies your payment.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
