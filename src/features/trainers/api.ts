import { apiRequest } from '@/lib/api';
import type { TrainerListItem } from '@/types/phase5';

export interface UpdateTrainerPayload {
  specialization?: string | null;
  bio?: string | null;
  experienceYrs?: number | null;
  schedule?: string | null;
  isPublic?: boolean;
  isActive?: boolean;
}

export interface AssignMemberTrainerPayload {
  memberId: string;
  trainerId: string | null;
}

export const trainersApi = {
  list() {
    return apiRequest<{ items: TrainerListItem[] }>('/trainers');
  },

  update(id: string, payload: UpdateTrainerPayload) {
    return apiRequest<TrainerListItem>(`/trainers/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  assignMember(payload: AssignMemberTrainerPayload) {
    return apiRequest<{
      id: string;
      memberCode: string;
      fullName: string;
      trainerId: string | null;
    }>('/trainers/assign-member', {
      method: 'POST',
      body: payload,
    });
  },
};
