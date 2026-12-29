import { z } from 'zod';

const BD_PHONE_REGEX = /^(?:\+?88)?(01[3-9]\d{8})$/;

function isValidBdPhone(value: string): boolean {
  return BD_PHONE_REGEX.test(value.replace(/[\s\-()]/g, ''));
}

export const joinFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    phone: z
      .string()
      .trim()
      .refine(isValidBdPhone, 'Enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).'),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
    address: z.string().trim().max(250).optional(),
    planSlug: z.string().trim().min(1, 'Please select a membership plan.'),
    paymentOption: z.enum(['BKASH', 'NAGAD', 'PAY_AT_GYM']),
    senderNumber: z.string().trim().optional(),
    amount: z.string().trim().optional(),
    trxId: z.string().trim().optional(),
    note: z.string().trim().max(300).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentOption === 'BKASH' || data.paymentOption === 'NAGAD') {
      if (!data.senderNumber || !isValidBdPhone(data.senderNumber)) {
        ctx.addIssue({
          code: 'custom',
          path: ['senderNumber'],
          message: 'Enter a valid bKash/Nagad sender number (e.g. 017XXXXXXXX).',
        });
      }

      const parsedAmount = Number(data.amount);
      if (!data.amount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: 'Enter the exact amount paid.',
        });
      }

      const cleanedTrx = (data.trxId ?? '').toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9]{6,32}$/.test(cleanedTrx)) {
        ctx.addIssue({
          code: 'custom',
          path: ['trxId'],
          message: 'Enter a valid Transaction ID (6-32 letters/digits).',
        });
      }
    }
  });

export type JoinFormValues = z.infer<typeof joinFormSchema>;
