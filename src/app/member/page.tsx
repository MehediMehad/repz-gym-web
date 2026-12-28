'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Clock, CreditCard, Wallet } from 'lucide-react';
import { QrPassCard } from '@/components/member/QrPassCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { MemberDashboardData } from '@/types/phase4';

export default function MemberDashboardPage() {
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<MemberDashboardData>('/member/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load dashboard.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Member Portal</CardTitle>
          <CardDescription className="text-destructive">{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground text-sm">Loading your portal...</p>;
  }

  const { member, currentMembership, summary } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {member.fullName}</h1>
          <p className="text-muted-foreground mt-1 font-mono text-xs">{member.memberCode}</p>
        </div>
        <Button asChild>
          <Link href="/member/payments">Renew / Submit Payment</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Clock className="text-primary h-4 w-4" aria-hidden="true" />
              Days Remaining
            </CardDescription>
            <CardTitle className="text-2xl">
              {currentMembership ? `${currentMembership.daysRemaining} days` : '—'}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <CalendarCheck className="text-primary h-4 w-4" aria-hidden="true" />
              Visits This Month
            </CardDescription>
            <CardTitle className="text-2xl">{summary.monthlyCheckIns}</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <CreditCard className="text-primary h-4 w-4" aria-hidden="true" />
              Total Paid
            </CardDescription>
            <CardTitle className="text-2xl text-emerald-400">
              ৳{summary.totalPaid.toLocaleString('en-BD')}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="text-primary h-4 w-4" aria-hidden="true" />
              Outstanding Due
            </CardDescription>
            <CardTitle className="text-primary text-2xl">
              ৳{summary.outstandingBalance.toLocaleString('en-BD')}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-stretch gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <QrPassCard
            qrToken={member.qrToken}
            fullName={member.fullName}
            memberCode={member.memberCode}
            status={member.status}
            planName={currentMembership?.planName}
          />
        </div>

        <Card className="flex flex-col lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Membership Overview</CardTitle>
            <CardDescription>Your current subscription and assigned trainer info.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4 text-sm">
            <div className="bg-background/60 grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground text-xs">Current Plan</p>
                <p className="font-semibold">{currentMembership?.planName ?? 'No active plan'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <Badge
                  variant={
                    currentMembership?.status === 'ACTIVE'
                      ? 'success'
                      : currentMembership?.status === 'PENDING'
                        ? 'warning'
                        : 'secondary'
                  }
                  className="mt-1"
                >
                  {currentMembership?.status ?? 'NONE'}
                </Badge>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Expiry Date</p>
                <p className="font-medium">
                  {currentMembership
                    ? new Date(currentMembership.expiryDate).toLocaleDateString()
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Last Check-In</p>
                <p className="font-medium">
                  {member.lastCheckInAt ? new Date(member.lastCheckInAt).toLocaleString() : 'Never'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Assigned Trainer</p>
                <p className="font-medium">{member.trainer?.fullName ?? 'Not assigned yet'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Pending Verifications</p>
                <p className="font-medium">{summary.pendingPaymentsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
