'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AlertCircle, Loader2, Pencil, QrCode, Search, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

const QrScannerPanel = dynamic(
  () => import('@/components/attendance/QrScannerPanel').then((mod) => mod.QrScannerPanel),
  {
    ssr: false,
    loading: () => (
      <div className="bg-background/60 text-muted-foreground flex min-h-64 items-center justify-center rounded-xl border text-sm">
        Loading scanner...
      </div>
    ),
  }
);
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TimePicker } from '@/components/ui/time-picker';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { AdminAttendanceList, AttendanceScanResult } from '@/types/phase4';

type AttendanceItem = AdminAttendanceList['items'][number];

function toLocalTimeInputValue(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function buildIsoFromDateAndTime(dateOnly: string, timeValue: string): string {
  const [hours, minutes] = timeValue.split(':').map(Number);
  const [year, month, day] = dateOnly.split('-').map(Number);
  const dt = new Date(year, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0, 0, 0);
  return dt.toISOString();
}

export default function AdminAttendancePage() {
  const [data, setData] = useState<AdminAttendanceList | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Manual Edit Check-In / Check-Out Modal
  const [editTarget, setEditTarget] = useState<AttendanceItem | null>(null);
  const [editCheckInTime, setEditCheckInTime] = useState('');
  const [editCheckOutTime, setEditCheckOutTime] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const loadList = useCallback(async (date?: string, searchQuery?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (searchQuery && searchQuery.trim()) params.set('search', searchQuery.trim());
    const query = params.toString() ? `?${params.toString()}` : '';
    try {
      const res = await apiRequest<AdminAttendanceList>(`/attendance${query}`);
      setData(res.data);
      if (!date) setSelectedDate(res.data.date);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to load attendance.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<AdminAttendanceList>('/attendance');
        if (!active) return;
        setData(res.data);
        setSelectedDate(res.data.date);
      } catch (err) {
        if (active) {
          toast.error(err instanceof ApiClientError ? err.message : 'Failed to load attendance.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAttendanceSuccess = useCallback(
    async (result: AttendanceScanResult, message: string) => {
      const description = `${result.member.fullName} (${result.member.memberCode})${
        result.warning ? ` • ${result.warning}` : ''
      }`;

      if (result.outcome === 'CHECKED_IN') {
        toast.success('Checked In', { description });
      } else if (result.outcome === 'CHECKED_OUT') {
        toast.success('Checked Out', { description });
      } else if (result.outcome === 'ALREADY_CHECKED_IN') {
        toast.warning('Already Checked In', { description: message });
      } else {
        toast.warning('Already Completed', { description: message });
      }

      setIsCheckInOpen(false);
      setIdentifier('');
      setModalError(null);
      await loadList(selectedDate, search);
    },
    [loadList, search, selectedDate]
  );

  const handleQrDecoded = useCallback(
    async (qrToken: string) => {
      setBusy(true);
      setModalError(null);
      try {
        const res = await apiRequest<AttendanceScanResult>('/attendance/scan', {
          method: 'POST',
          body: { qrToken },
        });
        await handleAttendanceSuccess(res.data, res.message);
      } catch (err) {
        const message = err instanceof ApiClientError ? err.message : 'QR scan failed.';
        setIsCheckInOpen(false);
        toast.error('Check-In Blocked', { description: message });
      } finally {
        setBusy(false);
      }
    },
    [handleAttendanceSuccess]
  );

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identifier.trim()) return;
    setBusy(true);
    setModalError(null);
    try {
      const res = await apiRequest<AttendanceScanResult>('/attendance/manual', {
        method: 'POST',
        body: { identifier: identifier.trim() },
      });
      await handleAttendanceSuccess(res.data, res.message);
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Manual check-in failed.');
    } finally {
      setBusy(false);
    }
  }

  function openEditModal(item: AttendanceItem) {
    setEditTarget(item);
    setEditCheckInTime(toLocalTimeInputValue(item.checkInAt));
    setEditCheckOutTime(toLocalTimeInputValue(item.checkOutAt));
    setEditError(null);
  }

  async function handleEditSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget || !editCheckInTime) return;

    const targetDateStr = data?.date ?? selectedDate;
    const checkInIso = buildIsoFromDateAndTime(targetDateStr, editCheckInTime);
    const checkOutIso = editCheckOutTime
      ? buildIsoFromDateAndTime(targetDateStr, editCheckOutTime)
      : null;

    setEditSaving(true);
    setEditError(null);
    try {
      await apiRequest(`/attendance/${editTarget.id}`, {
        method: 'PATCH',
        body: {
          checkInAt: checkInIso,
          checkOutAt: checkOutIso,
        },
      });
      toast.success('Attendance Updated', {
        description: `Updated times for ${editTarget.member.fullName}.`,
      });
      setEditTarget(null);
      await loadList(selectedDate, search);
    } catch (err) {
      setEditError(err instanceof ApiClientError ? err.message : 'Failed to update attendance.');
    } finally {
      setEditSaving(false);
    }
  }

  function handleOpenModal() {
    setModalError(null);
    setIsCheckInOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">QR Code Attendance</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Scan a member&rsquo;s QR pass or check in manually using Member Code / phone
            (Asia/Dhaka).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DatePicker
            value={selectedDate}
            onChange={(nextDate) => {
              setSelectedDate(nextDate);
              setPage(1);
              void loadList(nextDate, search);
            }}
          />

          <Button onClick={handleOpenModal}>
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Check In
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Total Check-Ins</CardDescription>
            <CardTitle className="text-2xl">{data?.summary.totalCheckIns ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Currently Inside</CardDescription>
            <CardTitle className="text-primary text-2xl">
              {data?.summary.currentlyInside ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Checked Out</CardDescription>
            <CardTitle className="text-2xl text-emerald-400">
              {data?.summary.checkedOut ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Attendance Log — {data?.date ?? selectedDate}</CardTitle>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              void loadList(selectedDate, search);
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, code..."
                className="w-full pl-9 sm:w-64"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>
        </CardHeader>
        <CardContent>
          {!data || data.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No attendance records found for this date.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-2 pr-4">Member</th>
                    <th className="py-2 pr-4">Phone</th>
                    <th className="py-2 pr-4">Check-In</th>
                    <th className="py-2 pr-4">Check-Out</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{item.member.fullName}</p>
                        <p className="text-muted-foreground font-mono text-xs">
                          {item.member.memberCode}
                        </p>
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 font-mono text-xs">
                        {item.member.phone}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {new Date(item.checkInAt).toLocaleTimeString()}
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {item.checkOutAt
                          ? new Date(item.checkOutAt).toLocaleTimeString()
                          : 'Inside'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{item.method}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(item)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={data.items.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Check-In / QR Scanner Modal */}
      <Dialog
        open={isCheckInOpen}
        onOpenChange={setIsCheckInOpen}
        title="Member Check In"
        description="Scan a member's QR pass or enter their Member Code / phone number."
        className="max-w-lg"
      >
        <div className="space-y-4">
          <QrScannerPanel onScan={(token) => void handleQrDecoded(token)} disabled={busy} />

          <form onSubmit={(e) => void handleManualSubmit(e)} className="flex gap-2 border-t pt-4">
            <Input
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Member Code (RG-...) or Phone"
            />
            <Button type="submit" disabled={busy} className="shrink-0">
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Check In
            </Button>
          </form>

          {modalError && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2 rounded-xl border p-3.5 text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}
        </div>
      </Dialog>

      {/* Manual Edit Check-In / Check-Out Modal */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        title="Update Check-In / Check-Out"
        description={
          editTarget ? `${editTarget.member.fullName} (${editTarget.member.memberCode})` : undefined
        }
        className="max-w-md"
      >
        <form onSubmit={(e) => void handleEditSave(e)} className="space-y-4">
          {editError && (
            <p
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm"
            >
              {editError}
            </p>
          )}

          <div className="space-y-1.5">
            <Label>Check-In Time *</Label>
            <TimePicker
              value={editCheckInTime}
              onChange={setEditCheckInTime}
              placeholder="Select check-in time"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Check-Out Time</Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditCheckOutTime(toLocalTimeInputValue(new Date().toISOString()))
                  }
                  className="text-primary text-xs font-medium hover:underline"
                >
                  Set Now
                </button>
                <button
                  type="button"
                  onClick={() => setEditCheckOutTime('')}
                  className="text-muted-foreground text-xs hover:underline"
                >
                  Clear (Inside)
                </button>
              </div>
            </div>
            <TimePicker
              value={editCheckOutTime}
              onChange={setEditCheckOutTime}
              placeholder="Still inside"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
              disabled={editSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={editSaving}>
              {editSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
