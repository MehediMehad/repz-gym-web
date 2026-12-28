import { env } from '@/config/env';
import type { ApiResponse } from '@/types/api';
import type { PublicGymInfo, PublicPaymentMethods } from '@/types/public';

export const FALLBACK_GYM_INFO: PublicGymInfo = {
  gym: {
    name: 'Repz Gym',
    tagline: 'Train Smarter. Track Better. Grow Stronger.',
    description:
      'Modern fitness facility in Bangladesh featuring strength & cardio zones, dedicated trainers, QR attendance, and hassle-free membership management.',
    phone: null,
    whatsapp: null,
    email: null,
    address: null,
    mapUrl: null,
    logoUrl: null,
    openHours: '6:00 AM - 10:30 PM',
  },
  plans: [],
  trainers: [],
};

export const FALLBACK_PAYMENT_METHODS: PublicPaymentMethods = {
  bkash: { available: false, number: null, label: 'Personal (Send Money)' },
  nagad: { available: false, number: null, label: 'Personal (Send Money)' },
  instructionsBn:
    'প্রদত্ত bKash বা Nagad পার্সোনাল নম্বরে Send Money করে আপনার Sender Number, Amount এবং TrxID সাবমিট করুন। অ্যাডমিন যাচাই করে কনফার্ম করলে আপনার মেম্বারশিপ Active হবে।',
  instructionsEn:
    'Send Money to the listed personal bKash or Nagad number, then submit your sender number, amount paid, and TrxID. Your membership activates after admin verification.',
};

export async function fetchPublicGymInfo(): Promise<PublicGymInfo> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch(`${env.apiBaseUrl}/public/gym-info`, {
      signal: controller.signal,
      next: { revalidate: 60 },
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return FALLBACK_GYM_INFO;
    }

    const json = (await res.json()) as ApiResponse<PublicGymInfo>;
    return json.success && json.data ? json.data : FALLBACK_GYM_INFO;
  } catch {
    return FALLBACK_GYM_INFO;
  }
}

export async function fetchPublicPaymentMethods(): Promise<PublicPaymentMethods> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const res = await fetch(`${env.apiBaseUrl}/public/payment-methods`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return FALLBACK_PAYMENT_METHODS;
    }

    const json = (await res.json()) as ApiResponse<PublicPaymentMethods>;
    return json.success && json.data ? json.data : FALLBACK_PAYMENT_METHODS;
  } catch {
    return FALLBACK_PAYMENT_METHODS;
  }
}
