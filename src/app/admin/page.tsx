'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  CreditCard,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { analyticsApi } from '@/features/analytics/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatBdt, formatShortDate } from '@/lib/format';
import type { AnalyticsOverviewData } from '@/types/phase6';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [months, setMonths] = React.useState('6');
  const [data, setData] = React.useState<AnalyticsOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadAnalytics = React.useCallback(async (selectedMonths: number, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await analyticsApi.overview(selectedMonths);
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const selectedMonths = Number(months);
    (async () => {
      try {
        const res = await analyticsApi.overview(selectedMonths);
        if (!active) return;
        setData(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard analytics.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [months]);

  const maxMonthlyValue = React.useMemo(() => {
    if (!data) return 1;
    const max = data.monthlySeries.reduce(
      (acc, point) => Math.max(acc, point.revenue, point.expenses),
      0
    );
    return max > 0 ? max : 1;
  }, [data]);

  const totalMethodAmount = React.useMemo(() => {
    if (!data) return 1;
    const sum = data.paymentMethods.reduce((acc, m) => acc + m.amount, 0);
    return sum > 0 ? sum : 1;
  }, [data]);

  const totalExpenseBreakdown = React.useMemo(() => {
    if (!data) return 1;
    const sum = data.expenseCategories.reduce((acc, c) => acc + c.amount, 0);
    return sum > 0 ? sum : 1;
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.fullName ?? 'Admin'}`}
        description="Repz Gym business analytics, revenue vs expenses, attendance, and member alerts."
        actions={
          <>
            <Select value={months} onValueChange={setMonths}>
              <SelectTrigger className="w-40" aria-label="Select analytics range">
                <SelectValue placeholder="Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">Last 3 Months</SelectItem>
                <SelectItem value="6">Last 6 Months</SelectItem>
                <SelectItem value="12">Last 12 Months</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => void loadAnalytics(Number(months), true)}
              disabled={refreshing}
            >
              <RefreshCw
                className={`mr-1.5 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <TableSkeleton rows={2} columns={4} />
          <TableSkeleton rows={4} columns={3} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAnalytics(Number(months))} />
      ) : data ? (
        <div className="space-y-6">
          {/* Financial KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="This Month Revenue"
              value={formatBdt(data.kpis.currentMonthRevenue)}
              icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <StatCard
              label="This Month Expenses"
              value={formatBdt(data.kpis.currentMonthExpenses)}
              icon={<TrendingDown className="h-4 w-4" aria-hidden="true" />}
              tone="danger"
            />
            <StatCard
              label="This Month Net Profit"
              value={formatBdt(data.kpis.currentMonthNetProfit)}
              icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
              tone={data.kpis.currentMonthNetProfit >= 0 ? 'primary' : 'danger'}
            />
            <StatCard
              label={`Pending Payments (${data.kpis.pendingPaymentsCount})`}
              value={formatBdt(data.kpis.pendingPaymentsAmount)}
              icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
              tone={data.kpis.pendingPaymentsCount > 0 ? 'warning' : 'default'}
            />
          </div>

          {/* Operational KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Active Members"
              value={data.kpis.activeMembers}
              icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <StatCard
              label="Total Members"
              value={data.kpis.totalMembers}
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              label="Today's Check-Ins"
              value={data.kpis.todayCheckIns}
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
              tone="primary"
            />
            <StatCard
              label="Currently Inside"
              value={data.kpis.currentlyInside}
              icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Revenue vs Expenses</CardTitle>
                  <CardDescription>
                    Total {formatBdt(data.kpis.totalRevenue)} revenue •{' '}
                    {formatBdt(data.kpis.totalExpenses)} expenses •{' '}
                    <span
                      className={
                        data.kpis.netProfit >= 0
                          ? 'font-medium text-emerald-400'
                          : 'text-destructive font-medium'
                      }
                    >
                      {formatBdt(data.kpis.netProfit)} net
                    </span>
                  </CardDescription>
                </div>
                <div className="text-muted-foreground flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    Revenue
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="bg-primary inline-block h-2.5 w-2.5 rounded-sm" />
                    Expenses
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex h-64 items-end gap-3 overflow-x-auto pt-6 pb-2 sm:gap-5">
                  {data.monthlySeries.map((point) => {
                    const revPct = Math.round((point.revenue / maxMonthlyValue) * 100);
                    const expPct = Math.round((point.expenses / maxMonthlyValue) * 100);
                    return (
                      <div
                        key={point.month}
                        className="flex min-w-[44px] flex-1 flex-col items-center gap-2"
                        title={`${point.month}: Revenue ${formatBdt(point.revenue)} | Expenses ${formatBdt(point.expenses)} | Net ${formatBdt(point.netProfit)}`}
                      >
                        <div className="flex h-48 w-full items-end justify-center gap-1.5">
                          <div
                            className="w-3.5 rounded-t bg-emerald-500 transition-all sm:w-5"
                            style={{ height: `${Math.max(revPct, point.revenue > 0 ? 4 : 1)}%` }}
                          />
                          <div
                            className="bg-primary w-3.5 rounded-t transition-all sm:w-5"
                            style={{ height: `${Math.max(expPct, point.expenses > 0 ? 4 : 1)}%` }}
                          />
                        </div>
                        <span className="text-muted-foreground text-xs font-medium">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Payment Methods</CardTitle>
                  <CardDescription>Confirmed collections by channel.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.paymentMethods.length === 0 ? (
                    <p className="text-muted-foreground text-xs">No confirmed payments in range.</p>
                  ) : (
                    data.paymentMethods.map((m) => {
                      const pct = Math.round((m.amount / totalMethodAmount) * 100);
                      return (
                        <div key={m.method} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">
                              {m.method} <span className="text-muted-foreground">({m.count})</span>
                            </span>
                            <span className="font-semibold">
                              {formatBdt(m.amount)}{' '}
                              <span className="text-muted-foreground font-normal">{pct}%</span>
                            </span>
                          </div>
                          <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                            <div
                              className="bg-primary h-full rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Top Expense Categories</CardTitle>
                  <CardDescription>Where operational spend is going.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.expenseCategories.length === 0 ? (
                    <p className="text-muted-foreground text-xs">No expenses recorded in range.</p>
                  ) : (
                    data.expenseCategories.slice(0, 4).map((c) => {
                      const pct = Math.round((c.amount / totalExpenseBreakdown) * 100);
                      return (
                        <div key={c.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium">{c.category}</span>
                            <span className="font-semibold">
                              {formatBdt(c.amount)}{' '}
                              <span className="text-muted-foreground font-normal">{pct}%</span>
                            </span>
                          </div>
                          <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                            <div
                              className="h-full rounded-full bg-amber-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Actionable Alerts */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Pending Payments Queue */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">Pending Verifications</CardTitle>
                  <CardDescription>Latest bKash/Nagad submissions.</CardDescription>
                </div>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/admin/payments">
                    View
                    <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="flex-1">
                {data.alerts.recentPendingPayments.length === 0 ? (
                  <EmptyState title="All caught up" description="No pending payments to verify." />
                ) : (
                  <div className="divide-y">
                    {data.alerts.recentPendingPayments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{p.member.fullName}</p>
                          <p className="text-muted-foreground truncate text-xs">
                            {p.paymentMethod} • {p.trxId ?? 'No TrxID'}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold">{formatBdt(p.amount)}</p>
                          <StatusBadge status="PENDING_VERIFICATION" className="mt-0.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Expiring Soon */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-1.5 text-base">
                    <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    Expiring Soon
                  </CardTitle>
                  <CardDescription>Memberships ending in next 7 days.</CardDescription>
                </div>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/admin/members">
                    Members
                    <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="flex-1">
                {data.alerts.expiringSoonMembers.length === 0 ? (
                  <EmptyState
                    title="No upcoming expiries"
                    description="No active memberships expire within 7 days."
                  />
                ) : (
                  <div className="divide-y">
                    {data.alerts.expiringSoonMembers.map((m) => (
                      <Link
                        key={m.membershipId}
                        href={`/admin/members/${m.memberId}`}
                        className="hover:bg-muted/40 flex items-center justify-between gap-2 rounded-md px-1 py-2.5 transition"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{m.fullName}</p>
                          <p className="text-muted-foreground truncate text-xs">
                            {m.planName} • {m.phone}
                          </p>
                        </div>
                        <Badge variant="warning" className="shrink-0">
                          {formatShortDate(m.expiryDate)}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Inactive Members */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">Inactive Members</CardTitle>
                  <CardDescription>No check-in in 7+ days.</CardDescription>
                </div>
                <Button asChild size="sm" variant="ghost">
                  <Link href="/admin/attendance">
                    Attendance
                    <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="flex-1">
                {data.alerts.inactiveMembers.length === 0 ? (
                  <EmptyState
                    title="Great retention!"
                    description="Every active member checked in recently."
                  />
                ) : (
                  <div className="divide-y">
                    {data.alerts.inactiveMembers.map((m) => (
                      <Link
                        key={m.id}
                        href={`/admin/members/${m.id}`}
                        className="hover:bg-muted/40 flex items-center justify-between gap-2 rounded-md px-1 py-2.5 transition"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{m.fullName}</p>
                          <p className="text-muted-foreground truncate text-xs">
                            {m.memberCode} • {m.phone}
                          </p>
                        </div>
                        <span className="text-muted-foreground shrink-0 text-xs">
                          {m.lastCheckInAt ? formatShortDate(m.lastCheckInAt) : 'Never'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
