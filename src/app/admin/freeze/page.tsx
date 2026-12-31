'use client';

import * as React from 'react';
import { Check, Eye, PauseCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { freezeApi } from '@/features/freeze/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { FreezeRequestItem } from '@/types/freeze';

export default function AdminFreezePage() {
  const [items, setItems] = React.useState<FreezeRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = React.useState('ALL');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const [reviewTarget, setReviewTarget] = React.useState<{
    item: FreezeRequestItem;
    action: 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [adminNote, setAdminNote] = React.useState('');
  const [reviewing, setReviewing] = React.useState(false);

  const [viewTarget, setViewTarget] = React.useState<FreezeRequestItem | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await freezeApi.list(statusFilter);
      setItems(res.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load freeze requests.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await freezeApi.list(statusFilter);
        if (!active) return;
        setItems(res.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load freeze requests.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function handleConfirmReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewing(true);
    try {
      await freezeApi.review(reviewTarget.item.id, {
        status: reviewTarget.action,
        adminNote: adminNote.trim() || null,
      });
      toast.success(
        reviewTarget.action === 'APPROVED'
          ? `Approved! Membership extended by ${reviewTarget.item.daysCount} days.`
          : 'Freeze request rejected.'
      );
      setReviewTarget(null);
      setAdminNote('');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to review freeze request.'));
    } finally {
      setReviewing(false);
    }
  }

  const pendingCount = items.filter((i) => i.status === 'PENDING').length;
  const approvedCount = items.filter((i) => i.status === 'APPROVED').length;
  const rejectedCount = items.filter((i) => i.status === 'REJECTED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Freeze Requests"
        description="Review member hold requests. Approving automatically extends membership expiry."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Pending"
          value={pendingCount}
          icon={<PauseCircle className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <StatCard label="Approved" value={approvedCount} tone="success" />
        <StatCard label="Rejected" value={rejectedCount} tone="danger" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Request Queue</CardTitle>
          <Select
            value={statusFilter}
            onValueChange={(s) => {
              setStatusFilter(s);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No freeze requests"
              description="Member hold requests will appear here for review."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Member</th>
                    <th className="py-3 pr-4 font-medium">Plan</th>
                    <th className="py-3 pr-4 font-medium">Dates</th>
                    <th className="py-3 pr-4 font-medium">Days</th>
                    <th className="py-3 pr-4 font-medium">Reason</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{item.member.fullName}</p>
                        <p className="text-muted-foreground text-xs">{item.member.memberCode}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{item.membership.planName}</td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {item.startDate} → {item.endDate}
                      </td>
                      <td className="py-3 pr-4 font-semibold">{item.daysCount}d</td>
                      <td className="max-w-xs py-3 pr-4 text-xs">
                        <button
                          type="button"
                          onClick={() => setViewTarget(item)}
                          className="hover:text-primary line-clamp-2 text-left break-words transition"
                        >
                          {item.reason}
                        </button>
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => setViewTarget(item)}>
                            <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Button>
                          {item.status === 'PENDING' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setAdminNote('');
                                  setReviewTarget({ item, action: 'APPROVED' });
                                }}
                              >
                                <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setAdminNote('');
                                  setReviewTarget({ item, action: 'REJECTED' });
                                }}
                              >
                                <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={items.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null);
        }}
        title={
          reviewTarget?.action === 'APPROVED' ? 'Approve Freeze Request' : 'Reject Freeze Request'
        }
        description={
          reviewTarget
            ? reviewTarget.action === 'APPROVED'
              ? `Extend ${reviewTarget.item.member.fullName}'s membership expiry by ${reviewTarget.item.daysCount} days.`
              : `Reject ${reviewTarget.item.member.fullName}'s freeze request.`
            : undefined
        }
        className="max-w-md"
      >
        <form onSubmit={handleConfirmReview} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fr-admin-note">Admin Note (optional)</Label>
            <Textarea
              id="fr-admin-note"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Write a note visible to the member..."
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={reviewTarget?.action === 'REJECTED' ? 'destructive' : 'default'}
              disabled={reviewing}
            >
              {reviewing
                ? 'Saving...'
                : reviewTarget?.action === 'APPROVED'
                  ? 'Confirm Approve'
                  : 'Confirm Reject'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(viewTarget)}
        onOpenChange={(open) => {
          if (!open) setViewTarget(null);
        }}
        title={viewTarget ? `Freeze Request — ${viewTarget.member.fullName}` : 'Freeze Request'}
        description={
          viewTarget ? `${viewTarget.member.memberCode} • ${viewTarget.member.phone}` : undefined
        }
        className="max-h-[90vh] max-w-xl overflow-y-auto"
      >
        {viewTarget && (
          <div className="space-y-4 text-sm">
            <div className="bg-background/60 grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground text-xs">Plan</p>
                <p className="font-medium">{viewTarget.membership.planName}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <div className="mt-1">
                  <StatusBadge status={viewTarget.status} />
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Freeze Dates</p>
                <p className="font-medium">
                  {viewTarget.startDate} → {viewTarget.endDate}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Duration</p>
                <p className="font-semibold">{viewTarget.daysCount} days</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs font-medium uppercase">Member Reason</p>
              <div className="bg-muted/30 rounded-lg border p-3.5 text-sm break-words whitespace-pre-line">
                {viewTarget.reason}
              </div>
            </div>

            {(viewTarget.adminNote || viewTarget.reviewedBy) && (
              <div className="space-y-1.5">
                <p className="text-muted-foreground text-xs font-medium uppercase">Admin Note</p>
                <div className="bg-muted/30 rounded-lg border p-3.5 text-sm break-words whitespace-pre-line">
                  {viewTarget.adminNote || 'No note provided.'}
                </div>
                {viewTarget.reviewedBy && (
                  <p className="text-muted-foreground text-xs">
                    Reviewed by {viewTarget.reviewedBy.fullName}
                    {viewTarget.reviewedAt ? ` • ${formatDateTime(viewTarget.reviewedAt)}` : ''}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
              {viewTarget.status === 'PENDING' && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const target = viewTarget;
                      setViewTarget(null);
                      setAdminNote('');
                      setReviewTarget({ item: target, action: 'REJECTED' });
                    }}
                  >
                    <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      const target = viewTarget;
                      setViewTarget(null);
                      setAdminNote('');
                      setReviewTarget({ item: target, action: 'APPROVED' });
                    }}
                  >
                    <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </Button>
                </>
              )}
              <Button type="button" variant="outline" onClick={() => setViewTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
