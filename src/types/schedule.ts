export type DayOfWeek =
  'SATURDAY' | 'SUNDAY' | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY';

export type SessionStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface TrainerAvailabilityShift {
  id?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  slotMinutes: number;
  maxPerSlot: number;
  isActive: boolean;
}

export interface TrainerAvailabilityResponse {
  trainer: {
    id: string;
    fullName: string;
    scheduleSummary: string | null;
  };
  shifts: TrainerAvailabilityShift[];
}

export interface BookableSlot {
  startTime: string;
  endTime: string;
  label: string;
  bookedCount: number;
  maxPerSlot: number;
  remainingCapacity: number;
  isFull: boolean;
  isBookedByMe: boolean;
}

export interface TrainerSlotsResponse {
  date: string;
  dayOfWeek: DayOfWeek;
  trainerId: string;
  trainerName: string;
  slots: BookableSlot[];
}

export interface TrainingSessionItem {
  id: string;
  trainerId: string;
  trainerName: string;
  member: {
    id: string;
    memberCode: string;
    fullName: string;
    phone: string;
  };
  sessionDate: string;
  startTime: string;
  endTime: string;
  timeLabel: string;
  status: SessionStatus;
  notes: string | null;
  createdAt: string;
}

export const DAYS_OF_WEEK: { value: DayOfWeek; label: string; short: string }[] = [
  { value: 'SATURDAY', label: 'Saturday', short: 'Sat' },
  { value: 'SUNDAY', label: 'Sunday', short: 'Sun' },
  { value: 'MONDAY', label: 'Monday', short: 'Mon' },
  { value: 'TUESDAY', label: 'Tuesday', short: 'Tue' },
  { value: 'WEDNESDAY', label: 'Wednesday', short: 'Wed' },
  { value: 'THURSDAY', label: 'Thursday', short: 'Thu' },
  { value: 'FRIDAY', label: 'Friday', short: 'Fri' },
];
