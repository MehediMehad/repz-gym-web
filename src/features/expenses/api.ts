import { apiRequest } from '@/lib/api';
import type { ExpenseCategory, ExpenseItem, ExpenseListResponse } from '@/types/phase5';
import type { PaymentMethod } from '@/types/core';

export interface CreateExpensePayload {
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  note?: string | null;
}

export type UpdateExpensePayload = Partial<CreateExpensePayload>;

export const expensesApi = {
  list(params: { category?: string; month?: string } = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'ALL') {
      query.set('category', params.category);
    }
    if (params.month) {
      query.set('month', params.month);
    }
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<ExpenseListResponse>(`/expenses${suffix}`);
  },

  create(payload: CreateExpensePayload) {
    return apiRequest<ExpenseItem>('/expenses', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: UpdateExpensePayload) {
    return apiRequest<ExpenseItem>(`/expenses/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ id: string }>(`/expenses/${id}`, {
      method: 'DELETE',
    });
  },
};
