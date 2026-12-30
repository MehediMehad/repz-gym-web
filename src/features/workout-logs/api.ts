import { apiRequest } from '@/lib/api';
import type { WorkoutLogItem, WorkoutLogListResponse } from '@/types/workout-logs';

export interface UpsertWorkoutLogPayload {
  planId?: string | null;
  logDate: string;
  dayLabel: string;
  exerciseName: string;
  setsDone?: number | null;
  repsDone?: string | null;
  weightKg?: number | null;
  completed?: boolean;
}

export const workoutLogsApi = {
  list(date?: string, memberId?: string) {
    const query = new URLSearchParams();
    if (date) query.set('date', date);
    if (memberId) query.set('memberId', memberId);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<WorkoutLogListResponse>(`/workout-logs${suffix}`);
  },

  upsert(payload: UpsertWorkoutLogPayload) {
    return apiRequest<{ log: WorkoutLogItem }>('/workout-logs', {
      method: 'POST',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ id: string }>(`/workout-logs/${id}`, {
      method: 'DELETE',
    });
  },
};
