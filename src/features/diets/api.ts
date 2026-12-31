import { apiRequest } from '@/lib/api';
import type { DietMealItem, DietPlanItem, MemberDietData } from '@/types/diets';

export interface SaveDietPlanPayload {
  title: string;
  goal?: string | null;
  dailyCalories?: number | null;
  waterLiters?: number | null;
  description?: string | null;
  meals: DietMealItem[];
}

export interface AssignDietPayload {
  memberId: string;
  dietPlanId: string;
  notes?: string | null;
}

export const dietsApi = {
  list() {
    return apiRequest<{ items: DietPlanItem[] }>('/diets');
  },

  myDiet() {
    return apiRequest<{ diet: MemberDietData | null }>('/diets/my');
  },

  create(payload: SaveDietPlanPayload) {
    return apiRequest('/diets', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: Partial<SaveDietPlanPayload> & { isActive?: boolean }) {
    return apiRequest(`/diets/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  assign(payload: AssignDietPayload) {
    return apiRequest('/diets/assign', {
      method: 'POST',
      body: payload,
    });
  },
};
