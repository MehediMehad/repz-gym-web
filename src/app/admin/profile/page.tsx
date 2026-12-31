'use client';

import * as React from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiRequest, getApiErrorMessage } from '@/lib/api';

export default function AdminProfilePage() {
  const { user } = useAuth();

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [savingPassword, setSavingPassword] = React.useState(false);

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update password.'));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Security"
        description="View your admin account details and update your login password."
      />

      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="text-primary h-4 w-4" aria-hidden="true" />
              Account Details
            </CardTitle>
            <CardDescription>Your active Repz Gym staff identity and role.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4 text-sm">
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Full Name</p>
              <p className="font-medium">{user?.fullName ?? '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Email Address</p>
              <p className="font-mono text-xs">{user?.email ?? '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Phone</p>
              <p className="font-mono text-xs">{user?.phone ?? '—'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Role</p>
              <div>{user?.role ? <Badge variant="brand">{user.role}</Badge> : '—'}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="text-primary h-4 w-4" aria-hidden="true" />
              Change Password
            </CardTitle>
            <CardDescription>
              Use 10+ characters with uppercase, lowercase, and a number.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ap-curr-pw">Current Password *</Label>
                <Input
                  id="ap-curr-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-new-pw">New Password *</Label>
                <Input
                  id="ap-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-confirm-pw">Confirm New Password *</Label>
                <Input
                  id="ap-confirm-pw"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
