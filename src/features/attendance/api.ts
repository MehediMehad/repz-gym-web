import { apiRequest } from '@/lib/api';
import type { AdminAttendanceList, AttendanceScanResult } from '@/types/phase4';

export interface UpdateAttendancePayload {
  checkInAt: string;
  checkOutAt: string | null;
  note?: string | null;
}

export const attendanceApi = {
  list(params: { date?: string; search?: string } = {}) {
    const query = new URLSearchParams();
    if (params.date) query.set('date', params.date);
    if (params.search?.trim()) query.set('search', params.search.trim());
    const qs = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<AdminAttendanceList>(`/attendance${qs}`);
  },

  scanQr(qrToken: string) {
    return apiRequest<AttendanceScanResult>('/attendance/scan', {
      method: 'POST',
      body: { qrToken },
    });
  },

  manualCheckIn(identifier: string, note?: string) {
    return apiRequest<AttendanceScanResult>('/attendance/manual', {
      method: 'POST',
      body: { identifier, note },
    });
  },

  update(id: string, payload: UpdateAttendancePayload) {
    return apiRequest(`/attendance/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },
};
