'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, QrCode, UserCheck } from 'lucide-react';
import { QrScannerPanel } from '@/components/attendance/QrScannerPanel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { AdminAttendanceList, AttendanceScanResult } from '@/types/phase4';

export default function AdminAttendancePage() {
  const [data, setData] = useState<AdminAttendanceList | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanResult, setScanResult] = useState<AttendanceScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const loadList = useCallback(async (date?: string) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    try {
      const res = await apiRequest<AdminAttendanceList>(`/attendance${query}`);
      setData(res.data);
      if (!date) setSelectedDate(res.data.date);
    } catch (err) {
      setScanError(err instanceof ApiClientError ? err.message : 'Failed to load attendance.');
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
          setScanError(err instanceof ApiClientError ? err.message : 'Failed to load attendance.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleQrDecoded = useCallback(
    async (qrToken: string) => {
      setBusy(true);
      setScanError(null);
      setScanResult(null);
      try {
        const res = await apiRequest<AttendanceScanResult>('/attendance/scan', {
          method: 'POST',
          body: { qrToken },
        });
        setScanResult(res.data);
        await loadList(selectedDate);
      } catch (err) {
        setScanError(err instanceof ApiClientError ? err.message : 'QR scan failed.');
      } finally {
        setBusy(false);
      }
    },
    [loadList, selectedDate]
  );

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identifier.trim()) return;
    setBusy(true);
    setScanError(null);
    setScanResult(null);
    try {
      const res = await apiRequest<AttendanceScanResult>('/attendance/manual', {
        method: 'POST',
        body: { identifier: identifier.trim() },
      });
      setScanResult(res.data);
      setIdentifier('');
      await loadList(selectedDate);
    } catch (err) {
      setScanError(err instanceof ApiClientError ? err.message : 'Manual check-in failed.');
    } finally {
      setBusy(false);
    }
  }

  function handleOpenModal() {
    setScanError(null);
    setScanResult(null);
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
          <div className="flex items-center gap-2">
            <Label htmlFor="att-date" className="text-xs whitespace-nowrap">
              View Date
            </Label>
            <Input
              id="att-date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                void loadList(e.target.value);
              }}
              className="w-40"
            />
          </div>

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

          {scanError && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive flex items-start gap-2 rounded-xl border p-3.5 text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{scanError}</span>
            </div>
          )}

          {scanResult && (
            <div className="space-y-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {scanResult.outcome.replace('_', ' ')}
                </span>
                <Badge variant="success">{scanResult.attendance.method}</Badge>
              </div>
              <p className="font-medium">
                {scanResult.member.fullName}{' '}
                <span className="text-muted-foreground font-mono text-xs">
                  ({scanResult.member.memberCode})
                </span>
              </p>
              {scanResult.warning && (
                <p className="text-xs font-medium text-amber-300">{scanResult.warning}</p>
              )}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
