'use client';

import * as React from 'react';
import { Megaphone, Pin } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { announcementsApi } from '@/features/announcements/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { AnnouncementItem } from '@/types/announcements';

export function NoticesBoardView() {
  const [items, setItems] = React.useState<AnnouncementItem[]>([]);
  const [priorityFilter, setPriorityFilter] = React.useState('ALL');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 6;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await announcementsApi.list(false);
      setItems(res.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load announcements.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await announcementsApi.list(false);
        if (!active) return;
        setItems(res.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load announcements.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    if (priorityFilter === 'ALL') return items;
    return items.filter((item) => item.priority === priorityFilter);
  }, [items, priorityFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements & Notices"
        description="Stay up to date with holiday notices, events, and updates from Repz Gym."
        actions={
          <Select
            value={priorityFilter}
            onValueChange={(p) => {
              setPriorityFilter(p);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40" aria-label="Filter by priority">
              <SelectValue placeholder="All Notices" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Notices</SelectItem>
              <SelectItem value="IMPORTANT">Important</SelectItem>
              <SelectItem value="EVENT">Event</SelectItem>
              <SelectItem value="INFO">Info</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {loading ? (
        <TableSkeleton rows={3} columns={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No announcements found"
          description="There are no active notices matching this filter right now."
        />
      ) : (
        <div className="space-y-4">
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
            <Card key={item.id} className={item.isPinned ? 'border-primary/40' : undefined}>
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-primary/15 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                      <Megaphone className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-1.5 text-base">
                        {item.isPinned && (
                          <Pin className="text-primary h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {item.title}
                      </CardTitle>
                      <CardDescription>
                        Posted {formatShortDate(item.publishedAt)}
                        {item.expiresAt ? ` • Valid until ${item.expiresAt}` : ''}
                      </CardDescription>
                    </div>
                  </div>
                  <StatusBadge status={item.priority} />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm whitespace-pre-line">{item.message}</p>
              </CardContent>
            </Card>
          ))}
          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
