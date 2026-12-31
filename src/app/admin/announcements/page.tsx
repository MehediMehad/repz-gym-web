'use client';

import * as React from 'react';
import { Megaphone, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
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
import { announcementsApi } from '@/features/announcements/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { AnnouncementItem, AnnouncementPriority } from '@/types/announcements';

export default function AdminAnnouncementsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [items, setItems] = React.useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 6;

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AnnouncementItem | null>(null);
  const [title, setTitle] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [priority, setPriority] = React.useState<AnnouncementPriority>('INFO');
  const [expiresAt, setExpiresAt] = React.useState('');
  const [isPinned, setIsPinned] = React.useState(false);
  const [showOnOverview, setShowOnOverview] = React.useState(false);
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await announcementsApi.list(true);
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
        const res = await announcementsApi.list(true);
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

  function openCreateModal() {
    setEditing(null);
    setTitle('');
    setMessage('');
    setPriority('INFO');
    setExpiresAt('');
    setIsPinned(false);
    setShowOnOverview(false);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEditModal(item: AnnouncementItem) {
    setEditing(item);
    setTitle(item.title);
    setMessage(item.message);
    setPriority(item.priority);
    setExpiresAt(item.expiresAt ?? '');
    setIsPinned(item.isPinned);
    setShowOnOverview(item.showOnOverview);
    setIsActive(item.isActive);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || message.trim().length < 5) {
      toast.error('Enter a valid title and message.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        priority,
        isPinned,
        showOnOverview,
        isActive,
        expiresAt: expiresAt || null,
      };
      if (editing) {
        await announcementsApi.update(editing.id, payload);
        toast.success('Announcement updated.');
      } else {
        await announcementsApi.create(payload);
        toast.success('Announcement published.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save announcement.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePin(item: AnnouncementItem) {
    try {
      await announcementsApi.update(item.id, { isPinned: !item.isPinned });
      toast.success(item.isPinned ? 'Announcement unpinned.' : 'Announcement pinned to top.');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update pin status.'));
    }
  }

  async function handleDelete(id: string) {
    try {
      await announcementsApi.remove(id);
      toast.success('Announcement deleted.');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete announcement.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Post gym notices, holiday schedules, offers, and events for all members."
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New Announcement
          </Button>
        }
      />

      {loading ? (
        <TableSkeleton rows={3} columns={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No announcements yet"
          description="Create your first notice to display it on every member's dashboard."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Post First Notice
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
            <Card key={item.id}>
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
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
                        Published {formatShortDate(item.publishedAt)}
                        {item.expiresAt ? ` • Expires ${item.expiresAt}` : ''}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={item.priority} />
                    <StatusBadge status={item.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    {item.showOnOverview && <Badge variant="brand">Overview</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm whitespace-pre-line">{item.message}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => void handleTogglePin(item)}>
                    <Pin className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    {item.isPinned ? 'Unpin' : 'Pin'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEditModal(item)}>
                    <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  {isOwner && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="ml-auto"
                      aria-label="Delete announcement"
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          <Pagination
            page={page}
            totalItems={items.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Announcement' : 'New Announcement'}
        description="Published active notices appear on the Member Portal Overview."
        className="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ann-title">Title *</Label>
            <Input
              id="ann-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Eid Holiday Notice"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ann-msg">Message *</Label>
            <Textarea
              id="ann-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the announcement details..."
              rows={4}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ann-priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as AnnouncementPriority)}
              >
                <SelectTrigger id="ann-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INFO">Info</SelectItem>
                  <SelectItem value="IMPORTANT">Important</SelectItem>
                  <SelectItem value="EVENT">Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Date (optional)</Label>
              <DatePicker
                value={expiresAt}
                onChange={setExpiresAt}
                placeholder="No expiry"
                className="w-full"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="accent-primary h-4 w-4 rounded"
              />
              Pin to top
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showOnOverview}
                onChange={(e) => setShowOnOverview(e.target.checked)}
                className="accent-primary h-4 w-4 rounded"
              />
              Show on Overview
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-primary h-4 w-4 rounded"
              />
              Active (visible to members)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Notice'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
