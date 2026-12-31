'use client';

import * as React from 'react';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { Eye, PauseCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { freezeApi } from '@/features/freeze/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { FreezeRequestItem } from '@/types/freeze';

export default function MemberFreezePage() {
  const [items, setItems] = React.useState<FreezeRequestItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = React.useState(false);
  const [startDate, setStartDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = React.useState(() => format(addDays(new Date(), 6), 'yyyy-MM-dd'));
  const [reason, setReason] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const [viewTarget, setViewTarget] = React.useState<FreezeRequestItem | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await freezeApi.list();
      setItems(res.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load freeze requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await freezeApi.list();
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
  }, []);

  const previewDays = React.useMemo(() => {
    if (!startDate || !endDate) return 0;
    return differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
  }, [startDate, endDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (previewDays < 7 || previewDays > 30) {
      toast.error('Freeze duration must be between 7 and 30 days.');
      return;
    }
    if (reason.trim().length < 5) {
      toast.error('Please write a brief reason.');
      return;
    }

    setSubmitting(true);
    try {
      await freezeApi.create({ startDate, endDate, reason: reason.trim() });
      toast.success('Freeze request submitted for admin review.');
      setReason('');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit freeze request.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membership Freeze"
        description="Need a break for travel or recovery? Request a 7–30 day membership hold."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Request Freeze
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PauseCircle className="text-primary h-4 w-4" aria-hidden="true" />
            My Freeze Requests
          </CardTitle>
          <CardDescription>
            Once approved, your membership expiry extends automatically by the approved days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={3} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No freeze requests yet"
              description="Click Request Freeze if you need to pause your active membership."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Dates</th>
                    <th className="py-3 pr-4 font-medium">Days</th>
                    <th className="py-3 pr-4 font-medium">Reason</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Admin Note</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                    <tr key={item.id}>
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
                      <td className="text-muted-foreground max-w-xs py-3 pr-4 text-xs">
                        {item.adminNote ? (
                          <button
                            type="button"
                            onClick={() => setViewTarget(item)}
                            className="hover:text-primary line-clamp-2 text-left break-words transition"
                          >
                            {item.adminNote}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => setViewTarget(item)}>
                          <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Button>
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
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Request Membership Freeze"
        description="Choose a start and end date between 7 and 30 days."
        className="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Start Date *</Label>
              <DatePicker value={startDate} onChange={setStartDate} className="w-full" />
            </div>
            <div className="space-y-1.5">
              <Label>End Date *</Label>
              <DatePicker value={endDate} onChange={setEndDate} className="w-full" />
            </div>
          </div>

          <div
            className={
              previewDays >= 7 && previewDays <= 30
                ? 'border-primary/30 bg-primary/10 rounded-lg border px-3.5 py-2 text-xs'
                : 'border-destructive/40 bg-destructive/10 text-destructive rounded-lg border px-3.5 py-2 text-xs'
            }
          >
            Total duration: <span className="font-bold">{previewDays} days</span> (allowed: 7–30
            days)
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fr-reason">Reason *</Label>
            <Textarea
              id="fr-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Traveling, medical recovery, exams..."
              rows={3}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || previewDays < 7 || previewDays > 30}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(viewTarget)}
        onOpenChange={(open) => {
          if (!open) setViewTarget(null);
        }}
        title="Freeze Request Details"
        description={viewTarget ? `${viewTarget.startDate} → ${viewTarget.endDate}` : undefined}
        className="max-h-[90vh] max-w-xl overflow-y-auto"
      >
        {viewTarget && (
          <div className="space-y-4 text-sm">
            <div className="bg-background/60 grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground text-xs">Duration</p>
                <p className="font-semibold">{viewTarget.daysCount} days</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <div className="mt-1">
                  <StatusBadge status={viewTarget.status} />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs font-medium uppercase">Your Reason</p>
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

            <div className="flex justify-end border-t pt-3">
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
