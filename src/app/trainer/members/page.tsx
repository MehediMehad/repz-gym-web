'use client';

import * as React from 'react';
import Link from 'next/link';
import { Activity, Search } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { TrainerDashboardMember } from '@/types/phase5';

export default function TrainerMembersPage() {
  const [members, setMembers] = React.useState<TrainerDashboardMember[]>([]);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await trainerPortalApi.dashboard();
      setMembers(res.data.members);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load assigned members.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await trainerPortalApi.dashboard();
        if (!active) return;
        setMembers(res.data.members);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load assigned members.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Members"
        description="Search your assigned members and inspect their body progress and workout logs."
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Assigned Directory ({filtered.length})</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, code, phone..."
                className="w-full pl-9 sm:w-64"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(s) => {
                setStatusFilter(s);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching members"
              description="Try adjusting your search or status filter."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Member</th>
                    <th className="py-3 pr-4 font-medium">Phone</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Last Check-In</th>
                    <th className="py-3 pr-4 font-medium">Active Workout</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/trainer/members/${m.id}`}
                          className="hover:text-primary font-medium transition"
                        >
                          {m.fullName}
                        </Link>
                        <p className="text-muted-foreground text-xs">{m.memberCode}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{m.phone}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {m.lastCheckInAt ? formatShortDate(m.lastCheckInAt) : 'Never'}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {m.activeWorkout ? m.activeWorkout.title : 'Not assigned'}
                      </td>
                      <td className="py-3 text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/trainer/members/${m.id}`}>
                            <Activity className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            View Progress
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
