'use client';

import * as React from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { WorkoutPlanManager } from '@/features/workouts/WorkoutPlanManager';
import { membersApi } from '@/features/members/api';

export default function AdminWorkoutsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const loadMembers = React.useCallback(async () => {
    const res = await membersApi.list({ limit: 100 });
    return res.data.items.map((m) => ({
      id: m.id,
      memberCode: m.memberCode,
      fullName: m.fullName,
      phone: m.phone,
    }));
  }, []);

  return (
    <WorkoutPlanManager
      mode="admin"
      canManage={isOwner}
      title="Workout Plans"
      description="Create reusable workout routines and assign them to Repz Gym members."
      loadMembers={loadMembers}
    />
  );
}
