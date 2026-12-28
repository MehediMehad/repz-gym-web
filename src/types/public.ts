export interface PublicGymSettings {
  name: string;
  tagline: string | null;
  description: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  mapUrl: string | null;
  logoUrl: string | null;
  openHours: string | null;
}

export interface PublicMembershipPlan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  durationType: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'CUSTOM';
  durationDays: number;
  price: number;
  benefits: string[];
}

export interface PublicTrainer {
  id: string;
  fullName: string;
  specialization: string | null;
  bio: string | null;
  experienceYrs: number | null;
  schedule: string | null;
  photoUrl: string | null;
}

export interface PublicGymInfo {
  gym: PublicGymSettings;
  plans: PublicMembershipPlan[];
  trainers: PublicTrainer[];
}

export interface PaymentMethodInfo {
  available: boolean;
  number: string | null;
  label: string;
}

export interface PublicPaymentMethods {
  bkash: PaymentMethodInfo;
  nagad: PaymentMethodInfo;
  instructionsBn: string;
  instructionsEn: string;
}

export interface JoinSubmissionResult {
  memberCode: string;
  fullName: string;
  planName: string;
  planPrice: number;
  durationDays: number;
  memberStatus: string;
  payment: {
    method: 'BKASH' | 'NAGAD' | 'CASH';
    amount: number;
    trxId: string | null;
    verificationStatus: 'PENDING_VERIFICATION' | 'CONFIRMED' | 'REJECTED';
  } | null;
  nextStep: string;
}

export interface GymSettingsRecord extends PublicGymSettings {
  id?: string;
  singletonKey: string;
}

export interface PaymentSettingsRecord {
  id?: string;
  singletonKey: string;
  bkashNumber: string | null;
  bkashLabel: string | null;
  nagadNumber: string | null;
  nagadLabel: string | null;
  instructionsBn: string | null;
  instructionsEn: string | null;
}
