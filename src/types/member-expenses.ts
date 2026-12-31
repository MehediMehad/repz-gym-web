export type MemberExpenseCategory =
  'GYM_FEE' | 'SUPPLEMENTS' | 'DIET_FOOD' | 'GEAR' | 'TRANSPORT' | 'OTHER';

export interface MemberExpenseItem {
  id: string;
  title: string;
  category: MemberExpenseCategory;
  amount: number;
  expenseDate: string;
  note: string | null;
  createdAt: string;
}

export interface MemberExpenseListResponse {
  summary: {
    count: number;
    personalTotal: number;
    gymFeesPaid: number;
    totalFitnessSpend: number;
    byCategory: Record<string, number>;
  };
  items: MemberExpenseItem[];
}
