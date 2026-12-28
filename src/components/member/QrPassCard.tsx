'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { MemberStatus } from '@/types/core';

interface QrPassCardProps {
  qrToken: string;
  fullName: string;
  memberCode: string;
  status: MemberStatus;
  planName?: string | null;
}

export function QrPassCard({ qrToken, fullName, memberCode, status, planName }: QrPassCardProps) {
  return (
    <Card className="border-primary/30 flex h-full flex-col items-center text-center">
      <CardHeader className="w-full">
        <CardTitle className="text-base">Digital QR Attendance Pass</CardTitle>
        <CardDescription>Scan at the Repz Gym front desk to check in or out.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-lg">
          <QRCodeSVG value={qrToken} size={184} level="M" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold">{fullName}</p>
          <p className="text-muted-foreground font-mono text-xs">{memberCode}</p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Badge
              variant={
                status === 'ACTIVE' ? 'success' : status === 'PENDING' ? 'warning' : 'destructive'
              }
            >
              {status}
            </Badge>
            {planName && <Badge variant="brand">{planName}</Badge>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
