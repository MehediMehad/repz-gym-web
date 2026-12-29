import { apiRequest } from '@/lib/api';
import type { WorkoutDay, WorkoutPlanItem } from '@/types/phase5';

export interface CreateWorkoutPlanPayload {
  title: string;
  goal?: string | null;
  difficulty?: string | null;
  description?: string | null;
  days: WorkoutDay[];
}

export interface UpdateWorkoutPlanPayload extends Partial<CreateWorkoutPlanPayload> {
  isActive?: boolean;
}

export interface AssignWorkoutPayload {
  memberId: string;
  workoutPlanId: string;
  notes?: string | null;
}

export const workoutsApi = {
  list() {
    return apiRequest<{ items: WorkoutPlanItem[] }>('/workouts');
  },

  create(payload: CreateWorkoutPlanPayload) {
    return apiRequest<WorkoutPlanItem>('/workouts', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: UpdateWorkoutPlanPayload) {
    return apiRequest<WorkoutPlanItem>(`/workouts/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  assign(payload: AssignWorkoutPayload) {
    return apiRequest('/workouts/assign', {
      method: 'POST',
      body: payload,
    });
  },
};
