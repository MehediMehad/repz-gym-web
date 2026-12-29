'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { TRAINER_NAV_ITEMS } from '@/constants/navigation';

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['TRAINER']}>
      <DashboardShell title="Trainer Panel" navItems={[...TRAINER_NAV_ITEMS]}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
