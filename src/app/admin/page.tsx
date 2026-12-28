'use client';

import { ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome, {user?.fullName}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Repz Gym Admin Console — Phase 1 Authentication &amp; RBAC foundation is active.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="text-primary h-4 w-4" aria-hidden="true" />
              Active Role
            </CardTitle>
            <CardDescription>
              Protected via HttpOnly cookies and backend RBAC guards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">{user?.role}</p>
            <p className="text-muted-foreground text-xs">{user?.email}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="text-primary h-4 w-4" aria-hidden="true" />
              Next Modules
            </CardTitle>
            <CardDescription>Coming in Phase 2 &amp; Phase 3.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Public Website, Join Now, bKash/Nagad Payment Settings, Verification Queue, Members, and
            QR Attendance.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
