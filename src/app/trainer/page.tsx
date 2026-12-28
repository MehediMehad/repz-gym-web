'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function TrainerDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Trainer Panel</h1>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.fullName}</CardTitle>
          <CardDescription>Trainer RBAC route is active and isolated.</CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Assigned members, workout plan builder, and progress tracking will be enabled in Phase 5.
        </CardContent>
      </Card>
    </div>
  );
}
