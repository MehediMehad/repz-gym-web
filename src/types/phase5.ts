import type { PaymentMethod } from '@/types/core';

export type ExpenseCategory =
  'RENT' | 'UTILITY' | 'SALARY' | 'MAINTENANCE' | 'MARKETING' | 'EQUIPMENT' | 'OTHER';

export interface TrainerListItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  specialization: string | null;
  bio: string | null;
  experienceYrs: number | null;
  schedule: string | null;
  isPublic: boolean;
  isActive: boolean;
  assignedMembersCount: number;
}

export interface WorkoutExercise {
  name: string;
  sets?: string;
  reps?: string;
}

export interface WorkoutDay {
  day: string;
  focus?: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlanItem {
  id: string;
  title: string;
  goal: string | null;
  difficulty: string | null;
  description: string | null;
  days: WorkoutDay[];
  isActive: boolean;
  createdBy: string;
  activeAssignments: number;
  createdAt: string;
}

export interface TrainerDashboardMember {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
  status: string;
  lastCheckInAt: string | null;
  activeWorkout: {
    assignmentId: string;
    planId: string;
    title: string;
    goal: string | null;
    notes: string | null;
  } | null;
}

export interface TrainerDashboardData {
  trainer: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string | null;
    specialization: string | null;
    bio?: string | null;
    experienceYrs?: number | null;
    schedule: string | null;
  };
  members: TrainerDashboardMember[];
}

export interface MemberWorkoutData {
  id: string;
  notes: string | null;
  startDate: string;
  assignedBy: string;
  plan: {
    id: string;
    title: string;
    goal: string | null;
    difficulty: string | null;
    description: string | null;
    days: WorkoutDay[];
  };
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  note: string | null;
  recordedBy: {
    id: string;
    fullName: string;
    role: string;
  };
  createdAt: string;
}

export interface ExpenseListResponse {
  summary: {
    count: number;
    totalAmount: number;
    byCategory: Record<string, number>;
  };
  items: ExpenseItem[];
}
