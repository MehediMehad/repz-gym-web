import { apiRequest } from '@/lib/api';
import type { PaginatedResult } from '@/types/auth';
import type { MemberDetail, MemberListItem } from '@/types/core';
import type { PortalCredentials } from '@/types/phase4';

export interface CreateMemberPayload {
  fullName: string;
  phone: string;
  email: string;
  address?: string;
  planId?: string;
}

export const membersApi = {
  list(params: { limit?: number; search?: string; status?: string } = {}) {
    const query = new URLSearchParams({ limit: String(params.limit ?? 50) });
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    return apiRequest<PaginatedResult<MemberListItem>>(`/members?${query.toString()}`);
  },

  getById(id: string) {
    return apiRequest<{ member: MemberDetail }>(`/members/${id}`);
  },

  create(payload: CreateMemberPayload) {
    return apiRequest(`/members`, {
      method: 'POST',
      body: payload,
    });
  },

  archive(id: string) {
    return apiRequest(`/members/${id}/archive`, { method: 'PATCH' });
  },

  portalAccess(id: string) {
    return apiRequest<PortalCredentials>(`/members/${id}/portal-access`, { method: 'POST' });
  },

  regenerateQr(id: string) {
    return apiRequest(`/members/${id}/regenerate-qr`, { method: 'POST' });
  },
};
