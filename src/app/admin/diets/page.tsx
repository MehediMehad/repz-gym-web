'use client';

import * as React from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { DietPlanManager } from '@/features/diets/DietPlanManager';
import { membersApi } from '@/features/members/api';

export default function AdminDietsPage() {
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
    <DietPlanManager
      mode="admin"
      canManage={isOwner}
      title="Diet Plans"
      description="Create reusable nutrition & meal plans and assign them to Repz Gym members."
      loadMembers={loadMembers}
    />
  );
}
