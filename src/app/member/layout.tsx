'use client';

import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';

const navItems: NavItem[] = [
  { href: '/member', label: 'Overview' },
  { href: '/member/payments', label: 'Payments & Renew' },
  { href: '/member/attendance', label: 'Attendance' },
  { href: '/member/profile', label: 'Profile & Password' },
];

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['MEMBER']}>
      <DashboardShell title="Member Portal" navItems={navItems}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
