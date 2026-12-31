import { apiRequest } from '@/lib/api';
import type { MemberWorkoutData, TrainerDashboardData } from '@/types/phase5';

export const trainerPortalApi = {
  dashboard() {
    return apiRequest<TrainerDashboardData>('/trainer/dashboard');
  },

  updateMemberNote(memberId: string, notes: string) {
    return apiRequest<{ id: string; notes: string; updatedAt: string }>(
      `/trainer/members/${memberId}/notes`,
      {
        method: 'PATCH',
        body: { notes },
      }
    );
  },

  memberWorkout() {
    return apiRequest<{ workout: MemberWorkoutData | null }>('/member/workout');
  },

  updateProfile(payload: {
    fullName?: string;
    specialization?: string | null;
    bio?: string | null;
    experienceYrs?: number | null;
  }) {
    return apiRequest('/trainer/profile', {
      method: 'PATCH',
      body: payload,
    });
  },
};
