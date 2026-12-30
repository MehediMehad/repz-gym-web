import { apiRequest } from '@/lib/api';
import type { BodyProgressResponse } from '@/types/progress';

export interface CreateProgressPayload {
  recordedAt: string;
  weightKg: number;
  heightCm?: number | null;
  bodyFatPct?: number | null;
  chestCm?: number | null;
  waistCm?: number | null;
  armCm?: number | null;
  note?: string | null;
}

export const progressApi = {
  list(memberId?: string) {
    const query = memberId ? `?memberId=${encodeURIComponent(memberId)}` : '';
    return apiRequest<BodyProgressResponse>(`/progress${query}`);
  },

  create(payload: CreateProgressPayload) {
    return apiRequest('/progress', {
      method: 'POST',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ id: string }>(`/progress/${id}`, {
      method: 'DELETE',
    });
  },
};
