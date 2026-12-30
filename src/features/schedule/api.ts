import { apiRequest } from '@/lib/api';
import type {
  SessionStatus,
  TrainerAvailabilityResponse,
  TrainerAvailabilityShift,
  TrainerSlotsResponse,
  TrainingSessionItem,
} from '@/types/schedule';

export interface BookSessionPayload {
  trainerId: string;
  memberId?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  notes?: string | null;
}

export const scheduleApi = {
  getAvailability(trainerId: string) {
    return apiRequest<TrainerAvailabilityResponse>(`/schedule/trainers/${trainerId}/availability`);
  },

  replaceAvailability(trainerId: string, shifts: TrainerAvailabilityShift[]) {
    return apiRequest<{
      trainerId: string;
      scheduleSummary: string | null;
      shifts: TrainerAvailabilityShift[];
    }>(`/schedule/trainers/${trainerId}/availability`, {
      method: 'PUT',
      body: { shifts },
    });
  },

  getSlots(trainerId: string, date: string) {
    return apiRequest<TrainerSlotsResponse>(`/schedule/trainers/${trainerId}/slots?date=${date}`);
  },

  listSessions(params: { date?: string; status?: string; trainerId?: string } = {}) {
    const query = new URLSearchParams();
    if (params.date) query.set('date', params.date);
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    if (params.trainerId && params.trainerId !== 'ALL') query.set('trainerId', params.trainerId);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<{ items: TrainingSessionItem[] }>(`/schedule/sessions${suffix}`);
  },

  bookSession(payload: BookSessionPayload) {
    return apiRequest<{ session: { id: string; sessionDate: string; status: SessionStatus } }>(
      '/schedule/sessions',
      {
        method: 'POST',
        body: payload,
      }
    );
  },

  updateSessionStatus(id: string, status: SessionStatus, notes?: string | null) {
    return apiRequest<{ session: { id: string; status: SessionStatus } }>(
      `/schedule/sessions/${id}/status`,
      {
        method: 'PATCH',
        body: { status, ...(notes !== undefined ? { notes } : {}) },
      }
    );
  },
};
