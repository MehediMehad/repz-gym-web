'use client';

import * as React from 'react';
import { KeyRound, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { apiRequest, getApiErrorMessage } from '@/lib/api';

export default function TrainerProfilePage() {
  const [fullName, setFullName] = React.useState('');
  const [specialization, setSpecialization] = React.useState('');
  const [experienceYrs, setExperienceYrs] = React.useState('');
  const [bio, setBio] = React.useState('');
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [savingPassword, setSavingPassword] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await trainerPortalApi.dashboard();
        if (!active) return;
        const t = res.data.trainer;
        setFullName(t.fullName);
        setSpecialization(t.specialization ?? '');
        setExperienceYrs(t.experienceYrs != null ? String(t.experienceYrs) : '');
        setBio(t.bio ?? '');
      } catch (err) {
        if (active) toast.error(getApiErrorMessage(err, 'Failed to load profile.'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await trainerPortalApi.updateProfile({
        fullName: fullName.trim() || undefined,
        specialization: specialization.trim() || null,
        experienceYrs: experienceYrs.trim() ? Number(experienceYrs) : null,
        bio: bio.trim() || null,
      });
      toast.success('Trainer profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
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
        description="Update your coaching profile or change your portal password."
      />

      <div className="grid items-stretch gap-6 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-base">Coaching Profile</CardTitle>
            <CardDescription>
              Phone, email, and website visibility are managed by Repz Gym admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tp-name">Full Name *</Label>
                <Input
                  id="tp-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tp-spec">Specialization</Label>
                  <Input
                    id="tp-spec"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="Strength & Conditioning"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tp-exp">Experience (Years)</Label>
                  <Input
                    id="tp-exp"
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYrs}
                    onChange={(e) => setExperienceYrs(e.target.value)}
                    placeholder="4"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-bio">Bio</Label>
                <Textarea
                  id="tp-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Certifications and coaching style..."
                  rows={3}
                />
              </div>
              <Button type="submit" disabled={savingProfile}>
                <Save className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </form>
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
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tp-curr-pw">Current Password *</Label>
                <Input
                  id="tp-curr-pw"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tp-new-pw">New Password *</Label>
                <Input
                  id="tp-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
