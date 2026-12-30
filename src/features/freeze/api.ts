import { apiRequest } from '@/lib/api';
import type { FreezeRequestItem } from '@/types/freeze';

export interface CreateFreezePayload {
  startDate: string;
  endDate: string;
  reason: string;
}

export interface ReviewFreezePayload {
  status: 'APPROVED' | 'REJECTED';
  adminNote?: string | null;
}

export const freezeApi = {
  list(status?: string) {
    const query = status && status !== 'ALL' ? `?status=${status}` : '';
    return apiRequest<{ items: FreezeRequestItem[] }>(`/freeze${query}`);
  },

  create(payload: CreateFreezePayload) {
    return apiRequest('/freeze', {
      method: 'POST',
      body: payload,
    });
  },

  review(id: string, payload: ReviewFreezePayload) {
    return apiRequest(`/freeze/${id}/review`, {
      method: 'PATCH',
      body: payload,
    });
  },
};
