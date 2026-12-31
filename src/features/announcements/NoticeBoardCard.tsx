'use client';

import * as React from 'react';
import { Megaphone, Pin } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { announcementsApi } from '@/features/announcements/api';
import { formatShortDate } from '@/lib/format';
import type { AnnouncementItem } from '@/types/announcements';

export function NoticeBoardCard() {
  const [items, setItems] = React.useState<AnnouncementItem[]>([]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await announcementsApi.list(false);
        if (!active) return;
        setItems(res.data.items.filter((item) => item.showOnOverview).slice(0, 3));
      } catch {
        // Silently ignore on overview card to avoid blocking main dashboard.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Megaphone className="text-primary h-4 w-4" aria-hidden="true" />
          Notice Board
        </CardTitle>
        <CardDescription>Latest announcements and updates from Repz Gym.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="bg-background/60 space-y-1.5 rounded-lg border p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {item.isPinned && <Pin className="text-primary h-3.5 w-3.5" aria-hidden="true" />}
                <p className="text-sm font-semibold">{item.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={item.priority} />
                <span className="text-muted-foreground text-[11px]">
                  {formatShortDate(item.publishedAt)}
                </span>
              </div>
            </div>
            <p className="text-muted-foreground text-xs whitespace-pre-line">{item.message}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
