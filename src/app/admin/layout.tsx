'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const navItems: NavItem[] = [
    { href: '/admin', label: 'Overview' },
    { href: '/admin/attendance', label: 'Attendance' },
    { href: '/admin/members', label: 'Members' },
    { href: '/admin/plans', label: 'Plans' },
    { href: '/admin/payments', label: 'Payments' },
    ...(user?.role === 'OWNER'
      ? [
          { href: '/admin/team', label: 'Team & Members' },
          { href: '/admin/settings', label: 'Gym & Payment Settings' },
        ]
      : []),
  ];

  return (
    <RoleGuard allowedRoles={['OWNER', 'MANAGER']}>
      <DashboardShell title="Admin Console" navItems={navItems}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
