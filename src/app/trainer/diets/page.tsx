'use client';

import * as React from 'react';
import { DietPlanManager } from '@/features/diets/DietPlanManager';
import { trainerPortalApi } from '@/features/trainer-portal/api';

export default function TrainerDietsPage() {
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
    <DietPlanManager
      mode="trainer"
      canManage
      title="Diet Plans"
      description="Build meal plans and assign them to your assigned members."
      loadMembers={loadMembers}
    />
  );
}
