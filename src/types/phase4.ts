import type { MemberStatus, MembershipStatus, PaymentMethod, VerificationStatus } from './core';

export interface MemberDashboardData {
  member: {
    id: string;
    memberCode: string;
    qrToken: string;
    fullName: string;
    phone: string;
    email: string;
    address: string | null;
    status: MemberStatus;
    joiningDate: string;
    lastCheckInAt: string | null;
    trainer: { id: string; fullName: string; specialization: string | null } | null;
  };
  currentMembership: {
    id: string;
    planName: string;
    durationDays: number;
    startDate: string;
    expiryDate: string;
    daysRemaining: number;
    priceSnapshot: number;
    amountPaid: number;
    status: MembershipStatus;
  } | null;
  summary: {
    totalExpected: number;
    totalPaid: number;
    outstandingBalance: number;
    pendingPaymentsCount: number;
    monthlyCheckIns: number;
  };
  availablePlans: Array<{
    id: string;
    name: string;
    slug: string;
    durationDays: number;
    price: number;
    description: string | null;
  }>;
}

export interface MemberPaymentRow {
  id: string;
  paymentMethod: PaymentMethod;
  senderNumber: string | null;
  amount: number;
  trxId: string | null;
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  receiptNumber: string | null;
  verifiedAt: string | null;
  createdAt: string;
  planName: string | null;
}

export interface MemberAttendanceRow {
  id: string;
  date: string;
  checkInAt: string;
  checkOutAt: string | null;
  method: 'QR' | 'MANUAL';
}

export interface AttendanceScanResult {
  outcome: 'CHECKED_IN' | 'ALREADY_CHECKED_IN' | 'CHECKED_OUT' | 'ALREADY_COMPLETED';
  retryAfterMinutes?: number | null;
  date: string;
  warning: string | null;
  attendance: {
    id: string;
    checkInAt: string;
    checkOutAt: string | null;
    method: 'QR' | 'MANUAL';
  };
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    phone: string;
    status: MemberStatus;
    planName: string | null;
    expiryDate: string | null;
    outstanding: number;
  };
}

export interface AdminAttendanceList {
  date: string;
  summary: {
    totalCheckIns: number;
    currentlyInside: number;
    checkedOut: number;
  };
  items: Array<{
    id: string;
    checkInDate: string;
    checkInAt: string;
    checkOutAt: string | null;
    method: 'QR' | 'MANUAL';
    member: {
      id: string;
      memberCode: string;
      fullName: string;
      phone: string;
      status: MemberStatus;
    };
    recordedBy: { id: string; fullName: string } | null;
  }>;
}

export interface PortalCredentials {
  email: string;
  temporaryPassword: string;
  isReset?: boolean;
}
