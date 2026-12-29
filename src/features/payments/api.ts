import { apiRequest } from '@/lib/api';
import type { PaginatedResult } from '@/types/auth';
import type { PaymentItem, PaymentMethod, ReceiptData } from '@/types/core';
import type { PortalCredentials } from '@/types/phase4';

export interface RecordManualPaymentPayload {
  memberId: string;
  paymentMethod: PaymentMethod;
  senderNumber?: string;
  amount: number;
  trxId?: string;
  note?: string;
}

export const paymentsApi = {
  list(params: { limit?: number; search?: string } = {}) {
    const query = new URLSearchParams({ limit: String(params.limit ?? 50) });
    if (params.search?.trim()) query.set('search', params.search.trim());
    return apiRequest<PaginatedResult<PaymentItem>>(`/payments?${query.toString()}`);
  },

  verificationQueue() {
    return apiRequest<{ items: PaymentItem[] }>('/payments/verification-queue');
  },

  recordManual(payload: RecordManualPaymentPayload) {
    return apiRequest<{ payment: PaymentItem }>('/payments/manual', {
      method: 'POST',
      body: payload,
    });
  },

  confirm(id: string) {
    return apiRequest<{ payment: PaymentItem; portalCredentials: PortalCredentials | null }>(
      `/payments/${id}/confirm`,
      { method: 'POST' }
    );
  },

  reject(id: string, reason: string) {
    return apiRequest<{ payment: PaymentItem }>(`/payments/${id}/reject`, {
      method: 'POST',
      body: { reason },
    });
  },

  receipt(id: string) {
    return apiRequest<ReceiptData>(`/payments/${id}/receipt`);
  },
};
