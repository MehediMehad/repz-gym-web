'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';

const navItems: NavItem[] = [{ href: '/trainer', label: 'My Workspace' }];

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['TRAINER']}>
      <DashboardShell title="Trainer Panel" navItems={navItems}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
