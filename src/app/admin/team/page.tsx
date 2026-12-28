'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { AuthUser, PaginatedResult, UserRole } from '@/types/auth';

type CreatableRole = Exclude<UserRole, 'OWNER'>;

export default function AdminTeamPage() {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<CreatableRole>('MEMBER');

  const fetchUsers = useCallback(async () => {
    try {
      const response = await apiRequest<PaginatedResult<AuthUser>>('/users?limit=50');
      setUsers(response.data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load users.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await apiRequest<PaginatedResult<AuthUser>>('/users?limit=50');
        if (active) {
          setUsers(response.data.items);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load users.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function resetForm() {
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setRole('MEMBER');
    setFormError(null);
  }

  function handleOpenModal() {
    resetForm();
    setIsModalOpen(true);
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      await apiRequest<{ user: AuthUser }>('/users', {
        method: 'POST',
        body: { fullName, email, phone: phone.trim(), password, role },
      });
      resetForm();
      setIsModalOpen(false);
      await fetchUsers();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to create user.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(target: AuthUser) {
    try {
      await apiRequest<{ user: AuthUser }>(`/users/${target.id}/status`, {
        method: 'PATCH',
        body: { isActive: !target.isActive },
      });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update status.');
    }
  }

  return (
    <RoleGuard allowedRoles={['OWNER']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Team &amp; Members</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Owner-only management for Manager, Trainer, and Member accounts.
            </p>
          </div>

          <Button onClick={handleOpenModal} className="w-full sm:w-auto">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create Account
          </Button>
        </div>

        <Dialog
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          title="Create User Account"
          description="Passwords require 10+ characters with uppercase, lowercase, and a number."
          className="max-w-2xl"
        >
          <form onSubmit={(e) => void handleCreateUser(e)} className="grid gap-4 sm:grid-cols-2">
            {formError && (
              <p
                role="alert"
                className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm sm:col-span-2"
              >
                {formError}
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="user-name">Full Name</Label>
              <Input
                id="user-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tariq Ahmed"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@repzgym.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-phone">Phone (WhatsApp)</Label>
              <Input
                id="user-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX (WhatsApp)"
              />
              <p className="text-muted-foreground text-xs">
                Please provide an active WhatsApp number.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-role">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as CreatableRole)}>
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Gym Member</SelectItem>
                  <SelectItem value="TRAINER">Trainer</SelectItem>
                  <SelectItem value="MANAGER">Manager / Receptionist</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="user-password">Temporary Password</Label>
              <Input
                id="user-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 10 characters"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Create Account
              </Button>
            </div>
          </form>
        </Dialog>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registered Users</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <p role="alert" className="text-destructive mb-4 text-sm">
                {error}
              </p>
            )}
            {isLoading ? (
              <p className="text-muted-foreground text-sm">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="text-muted-foreground text-sm">No users found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs uppercase">
                    <tr>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-medium">{item.fullName}</td>
                        <td className="text-muted-foreground py-3 pr-4">{item.email}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={item.role === 'OWNER' ? 'brand' : 'secondary'}>
                            {item.role}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={item.isActive ? 'success' : 'destructive'}>
                            {item.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {item.role !== 'OWNER' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleToggleStatus(item)}
                            >
                              {item.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
