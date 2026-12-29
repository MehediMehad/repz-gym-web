'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, QrCode, UserCheck, X } from 'lucide-react';
import { QrScannerPanel } from '@/components/attendance/QrScannerPanel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { AdminAttendanceList, AttendanceScanResult } from '@/types/phase4';

interface PageAlert {
  type: 'success' | 'warning' | 'error';
  title: string;
  message: string;
  memberLine?: string;
}

export default function AdminAttendancePage() {
  const [data, setData] = useState<AdminAttendanceList | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [pageAlert, setPageAlert] = useState<PageAlert | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadList = useCallback(async (date?: string) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    try {
      const res = await apiRequest<AdminAttendanceList>(`/attendance${query}`);
      setData(res.data);
      if (!date) setSelectedDate(res.data.date);
    } catch (err) {
      setPageAlert({
        type: 'error',
        title: 'Error',
        message: err instanceof ApiClientError ? err.message : 'Failed to load attendance.',
      });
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
          setPageAlert({
            type: 'error',
            title: 'Error',
            message: err instanceof ApiClientError ? err.message : 'Failed to load attendance.',
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAttendanceSuccess = useCallback(
    async (result: AttendanceScanResult, message: string) => {
      const memberLine = `${result.member.fullName} (${result.member.memberCode})${
        result.warning ? ` • ${result.warning}` : ''
      }`;

      if (result.outcome === 'CHECKED_IN') {
        setPageAlert({
          type: 'success',
          title: 'Checked In',
          message,
          memberLine,
        });
      } else if (result.outcome === 'CHECKED_OUT') {
        setPageAlert({
          type: 'success',
          title: 'Checked Out',
          message,
          memberLine,
        });
      } else if (result.outcome === 'ALREADY_CHECKED_IN') {
        setPageAlert({
          type: 'warning',
          title: 'Already Checked In',
          message,
          memberLine,
        });
      } else {
        setPageAlert({
          type: 'warning',
          title: 'Already Completed',
          message,
          memberLine,
        });
      }

      // Close modal immediately after processing so the scanner stops and can't double-submit.
      setIsCheckInOpen(false);
      setIdentifier('');
      setModalError(null);
      await loadList(selectedDate);
    },
    [loadList, selectedDate]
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
        setPageAlert({ type: 'error', title: 'Check-In Blocked', message });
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
              void loadList(nextDate);
            }}
          />

          <Button onClick={handleOpenModal}>
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Check In
          </Button>
        </div>
      </div>

      {pageAlert && (
        <div
          role="alert"
          className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
            pageAlert.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : pageAlert.type === 'warning'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-destructive/40 bg-destructive/10 text-destructive'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {pageAlert.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            ) : pageAlert.type === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">{pageAlert.title}</p>
              <p className="opacity-90">{pageAlert.message}</p>
              {pageAlert.memberLine && (
                <p className="font-mono text-xs opacity-80">{pageAlert.memberLine}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPageAlert(null)}
            aria-label="Dismiss alert"
            className="rounded p-1 opacity-70 transition hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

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
        <CardHeader>
          <CardTitle className="text-base">
            Attendance Log — {data?.date ?? selectedDate}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!data || data.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">No attendance recorded for this date.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-2 pr-4">Member</th>
                    <th className="py-2 pr-4">Phone</th>
                    <th className="py-2 pr-4">Check-In</th>
                    <th className="py-2 pr-4">Check-Out</th>
                    <th className="py-2">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.items.map((item) => (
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
                      <td className="py-3">
                        <Badge variant="secondary">{item.method}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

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
    </div>
  );
}
