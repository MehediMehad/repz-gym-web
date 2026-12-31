import { apiRequest } from '@/lib/api';
import type {
  MemberExpenseCategory,
  MemberExpenseItem,
  MemberExpenseListResponse,
} from '@/types/member-expenses';

export interface SaveMemberExpensePayload {
  title: string;
  category: MemberExpenseCategory;
  amount: number;
  expenseDate: string;
  note?: string | null;
}

export const memberExpensesApi = {
  list(params: { category?: string; month?: string } = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'ALL') {
      query.set('category', params.category);
    }
    if (params.month) {
      query.set('month', params.month);
    }
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<MemberExpenseListResponse>(`/member-expenses${suffix}`);
  },

  create(payload: SaveMemberExpensePayload) {
    return apiRequest<{ expense: MemberExpenseItem }>('/member-expenses', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: Partial<SaveMemberExpensePayload>) {
    return apiRequest<{ expense: MemberExpenseItem }>(`/member-expenses/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ id: string }>(`/member-expenses/${id}`, {
      method: 'DELETE',
    });
  },
};
