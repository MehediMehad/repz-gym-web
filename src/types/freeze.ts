export type FreezeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface FreezeRequestItem {
  id: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    phone: string;
  };
  membership: {
    id: string;
    planName: string;
    expiryDate: string;
  };
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: FreezeStatus;
  adminNote: string | null;
  reviewedBy: { id: string; fullName: string } | null;
  reviewedAt: string | null;
  createdAt: string;
}
