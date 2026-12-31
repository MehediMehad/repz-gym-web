import { apiRequest } from '@/lib/api';
import type { AnnouncementItem, AnnouncementPriority } from '@/types/announcements';

export interface SaveAnnouncementPayload {
  title: string;
  message: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  showOnOverview: boolean;
  isActive: boolean;
  expiresAt?: string | null;
}

export const announcementsApi = {
  list(includeInactive = false) {
    const query = includeInactive ? '?includeInactive=true' : '';
    return apiRequest<{ items: AnnouncementItem[] }>(`/announcements${query}`);
  },

  create(payload: SaveAnnouncementPayload) {
    return apiRequest('/announcements', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: Partial<SaveAnnouncementPayload>) {
    return apiRequest(`/announcements/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ id: string }>(`/announcements/${id}`, {
      method: 'DELETE',
    });
  },
};
