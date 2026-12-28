'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function MemberDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Member Portal</h1>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.fullName}</CardTitle>
          <CardDescription>
            Your personal Repz Gym portal is secured with HttpOnly cookies.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Digital QR Attendance Pass, payment history, manual bKash/Nagad renewals, and workout
          plans will be enabled in Phases 3–5.
        </CardContent>
      </Card>
    </div>
  );
}
