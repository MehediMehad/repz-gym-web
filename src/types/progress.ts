export type BmiCategory = 'Underweight' | 'Normal' | 'Overweight' | 'Obese' | null;

export interface BodyProgressItem {
  id: string;
  recordedAt: string;
  weightKg: number;
  heightCm: number | null;
  bmi: number | null;
  bmiCategory: BmiCategory;
  bodyFatPct: number | null;
  chestCm: number | null;
  waistCm: number | null;
  armCm: number | null;
  note: string | null;
  createdAt: string;
}

export interface BodyProgressSummary {
  count: number;
  latestWeight: number | null;
  startingWeight: number | null;
  weightChange: number | null;
  latestBmi: number | null;
  bmiCategory: BmiCategory;
  lastKnownHeightCm: number | null;
}

export interface BodyProgressResponse {
  summary: BodyProgressSummary;
  items: BodyProgressItem[];
}
