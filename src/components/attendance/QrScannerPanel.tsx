'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QrScannerPanelProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

const READER_ID = 'repz-gym-qr-reader';

export function QrScannerPanel({ onScan, disabled = false }: QrScannerPanelProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastTokenRef = useRef<{ token: string; time: number }>({ token: '', time: 0 });
  const mountedRef = useRef(true);
  const [isActive, setIsActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  async function stopScanner() {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      // ignore teardown errors
    } finally {
      scannerRef.current = null;
      if (mountedRef.current) {
        setIsActive(false);
      }
    }
  }

  async function startScanner() {
    setCameraError(null);
    if (scannerRef.current) return;

    try {
      const scanner = new Html5Qrcode(READER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const now = Date.now();
          if (
            disabled ||
            (lastTokenRef.current.token === decodedText && now - lastTokenRef.current.time < 4000)
          ) {
            return;
          }
          lastTokenRef.current = { token: decodedText, time: now };
          onScan(decodedText);
        },
        () => {
          // ignore per-frame decode misses
        }
      );

      if (!mountedRef.current) {
        await scanner.stop().catch(() => undefined);
        scanner.clear();
        scannerRef.current = null;
        return;
      }

      setIsActive(true);
    } catch (err) {
      scannerRef.current = null;
      if (mountedRef.current) {
        setIsActive(false);
        setCameraError(
          err instanceof Error
            ? err.message
            : 'Unable to access camera. Use manual check-in instead.'
        );
      }
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const scanner = scannerRef.current;
      if (scanner) {
        scannerRef.current = null;
        if (scanner.isScanning) {
          void scanner
            .stop()
            .then(() => scanner.clear())
            .catch(() => undefined);
        }
      }
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Keep the html5-qrcode container empty so React never clashes with its DOM mutations. */}
      <div className="bg-background/60 relative min-h-64 w-full overflow-hidden rounded-xl border">
        <div id={READER_ID} className="w-full" />
        {!isActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4">
            <p className="text-muted-foreground text-center text-sm">
              Click &ldquo;Start Camera&rdquo; to scan a member&rsquo;s QR pass.
            </p>
          </div>
        )}
      </div>

      {cameraError && (
        <p role="alert" className="text-destructive text-xs">
          {cameraError}
        </p>
      )}

      <div className="flex gap-2">
        {!isActive ? (
          <Button type="button" onClick={() => void startScanner()} className="w-full">
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start Camera Scanner
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={() => void stopScanner()}
            className="w-full"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            Stop Camera
          </Button>
        )}
      </div>
    </div>
  );
}
