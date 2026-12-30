export interface WorkoutLogItem {
  id: string;
  planId: string | null;
  logDate: string;
  dayLabel: string;
  exerciseName: string;
  setsDone: number | null;
  repsDone: string | null;
  weightKg: number | null;
  completed: boolean;
}

export interface WorkoutLogListResponse {
  date: string;
  activeDaysLast7: number;
  items: WorkoutLogItem[];
}
