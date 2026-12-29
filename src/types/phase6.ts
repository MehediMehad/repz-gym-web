import type { PaymentMethod } from '@/types/core';
import type { ExpenseCategory } from '@/types/phase5';

export interface AnalyticsKpis {
  totalMembers: number;
  activeMembers: number;
  pendingMembers: number;
  expiredMembers: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmount: number;
  todayCheckIns: number;
  currentlyInside: number;
  currentMonthRevenue: number;
  currentMonthExpenses: number;
  currentMonthNetProfit: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
}

export interface MonthlySeriesPoint {
  month: string;
  label: string;
  revenue: number;
  expenses: number;
  netProfit: number;
}

export interface PaymentMethodBreakdown {
  method: PaymentMethod;
  amount: number;
  count: number;
}

export interface ExpenseCategoryBreakdown {
  category: ExpenseCategory;
  amount: number;
}

export interface ExpiringSoonMember {
  membershipId: string;
  memberId: string;
  memberCode: string;
  fullName: string;
  phone: string;
  planName: string;
  expiryDate: string;
}

export interface InactiveMemberAlert {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
  lastCheckInAt: string | null;
}

export interface PendingPaymentAlert {
  id: string;
  amount: number;
  paymentMethod: PaymentMethod;
  trxId: string | null;
  senderNumber: string | null;
  createdAt: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
  };
}

export interface AnalyticsOverviewData {
  kpis: AnalyticsKpis;
  monthlySeries: MonthlySeriesPoint[];
  paymentMethods: PaymentMethodBreakdown[];
  expenseCategories: ExpenseCategoryBreakdown[];
  alerts: {
    expiringSoonMembers: ExpiringSoonMember[];
    inactiveMembers: InactiveMemberAlert[];
    recentPendingPayments: PendingPaymentAlert[];
  };
}
