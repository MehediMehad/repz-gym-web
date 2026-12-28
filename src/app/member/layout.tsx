'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';

const navItems: NavItem[] = [{ href: '/member', label: 'My Portal' }];

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['MEMBER']}>
      <DashboardShell title="Member Portal" navItems={navItems}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
