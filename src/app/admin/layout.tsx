'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell, type NavItem } from '@/components/layout/DashboardShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const navItems: NavItem[] = [
    { href: '/admin', label: 'Overview' },
    ...(user?.role === 'OWNER'
      ? [
          { href: '/admin/users', label: 'Users & Roles' },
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
