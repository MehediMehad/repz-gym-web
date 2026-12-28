export type MemberStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'INACTIVE' | 'ARCHIVED';
export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
export type PlanDurationType = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'CUSTOM';
export type PaymentMethod = 'BKASH' | 'NAGAD' | 'CASH';
export type VerificationStatus = 'PENDING_VERIFICATION' | 'CONFIRMED' | 'REJECTED';

export interface MembershipPlanItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  durationType: PlanDurationType;
  durationDays: number;
  price: number;
  benefits: string[];
  isPublic: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface MemberListItem {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  status: MemberStatus;
  joiningDate: string;
  lastCheckInAt: string | null;
  trainer: { id: string; fullName: string } | null;
  currentMembership: {
    id: string;
    planName: string;
    status: MembershipStatus;
    startDate: string;
    expiryDate: string;
    priceSnapshot: number;
    amountPaid: number;
    outstanding: number;
  } | null;
}

export interface MemberDetail {
  id: string;
  memberCode: string;
  qrToken: string;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  photoUrl: string | null;
  status: MemberStatus;
  joiningDate: string;
  lastCheckInAt: string | null;
  archivedAt: string | null;
  trainer: { id: string; fullName: string; specialization: string | null } | null;
  summary: {
    totalExpected: number;
    totalPaid: number;
    outstandingBalance: number;
  };
  memberships: Array<{
    id: string;
    planId: string;
    planName: string;
    durationDays: number;
    startDate: string;
    expiryDate: string;
    priceSnapshot: number;
    amountPaid: number;
    outstanding: number;
    status: MembershipStatus;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    paymentMethod: PaymentMethod;
    senderNumber: string | null;
    receiverNumber: string | null;
    amount: number;
    trxId: string | null;
    hasProof: boolean;
    submittedBy: 'MEMBER' | 'ADMIN';
    verificationStatus: VerificationStatus;
    allocationType: 'FULL' | 'PARTIAL' | 'REFUND';
    receiptNumber: string | null;
    rejectionReason: string | null;
    verifiedAt: string | null;
    createdAt: string;
  }>;
}

export interface PaymentItem {
  id: string;
  memberId: string;
  membershipId: string | null;
  paymentMethod: PaymentMethod;
  senderNumber: string | null;
  receiverNumber: string | null;
  amount: number;
  trxId: string | null;
  hasProof: boolean;
  submittedBy: 'MEMBER' | 'ADMIN';
  verificationStatus: VerificationStatus;
  allocationType: 'FULL' | 'PARTIAL' | 'REFUND';
  verifiedAt: string | null;
  rejectionReason: string | null;
  receiptNumber: string | null;
  note: string | null;
  createdAt: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    phone: string;
    status: MemberStatus;
  };
  membership: {
    id: string;
    planName: string;
    durationDays: number;
    priceSnapshot: number;
    amountPaid: number;
    status: MembershipStatus;
  } | null;
  verifiedBy: {
    id: string;
    fullName: string;
    role: string;
  } | null;
}

export interface ReceiptData {
  gym: {
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
  };
  payment: PaymentItem;
}
