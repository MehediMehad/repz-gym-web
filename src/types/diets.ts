export interface DietMealItem {
  timeLabel: string;
  items: string;
  calories?: number | null;
  note?: string;
}

export interface DietPlanItem {
  id: string;
  title: string;
  goal: string | null;
  dailyCalories: number | null;
  waterLiters: number | null;
  description: string | null;
  meals: DietMealItem[];
  isActive: boolean;
  createdBy: string;
  activeAssignments: number;
  createdAt: string;
}

export interface MemberDietData {
  id: string;
  notes: string | null;
  startDate: string;
  assignedBy: string;
  plan: {
    id: string;
    title: string;
    goal: string | null;
    dailyCalories: number | null;
    waterLiters: number | null;
    description: string | null;
    meals: DietMealItem[];
  };
}
