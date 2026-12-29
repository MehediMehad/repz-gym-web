'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getAdminNavItems } from '@/constants/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  return (
    <RoleGuard allowedRoles={['OWNER', 'MANAGER']}>
      <DashboardShell title="Admin Console" navItems={getAdminNavItems(user?.role)}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
