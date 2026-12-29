'use client';

import * as React from 'react';
import { WorkoutPlanManager } from '@/features/workouts/WorkoutPlanManager';
import { trainerPortalApi } from '@/features/trainer-portal/api';

export default function TrainerWorkoutsPage() {
  const loadMembers = React.useCallback(async () => {
    const res = await trainerPortalApi.dashboard();
    return res.data.members.map((m) => ({
      id: m.id,
      memberCode: m.memberCode,
      fullName: m.fullName,
      phone: m.phone,
    }));
  }, []);

  return (
    <WorkoutPlanManager
      mode="trainer"
      canManage
      title="Workout Plans"
      description="Build your workout routines and assign them to your assigned members."
      loadMembers={loadMembers}
    />
  );
}
