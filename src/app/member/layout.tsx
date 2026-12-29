'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { MEMBER_NAV_ITEMS } from '@/constants/navigation';

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['MEMBER']}>
      <DashboardShell title="Member Portal" navItems={[...MEMBER_NAV_ITEMS]}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
