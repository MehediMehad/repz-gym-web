'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { env } from '@/config/env';
import { ApiClientError, apiRequest } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DatabaseHealthData, ServerHealthData } from '@/types/api';

type CheckState = 'loading' | 'ok' | 'warning' | 'error';

interface HealthCheckResult<T> {
  state: CheckState;
  message: string;
  data?: T;
}

export function SystemHealthCard() {
  const [server, setServer] = useState<HealthCheckResult<ServerHealthData>>({
    state: 'loading',
    message: 'Checking backend API...',
  });
  const [database, setDatabase] = useState<HealthCheckResult<DatabaseHealthData>>({
    state: 'loading',
    message: 'Checking database connection...',
  });
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const runChecks = useCallback(async (isInitial = false) => {
    if (!isInitial) {
      setIsRefreshing(true);
    }

    const [serverResult, dbResult] = await Promise.allSettled([
      apiRequest<ServerHealthData>('/health'),
      apiRequest<DatabaseHealthData>('/health/db'),
    ]);

    if (serverResult.status === 'fulfilled') {
      setServer({
        state: 'ok',
        message: serverResult.value.message,
        data: serverResult.value.data,
      });
    } else {
      const reason = serverResult.reason;
      const msg = reason instanceof ApiClientError ? reason.message : 'Unable to reach backend API';
      setServer({ state: 'error', message: msg });
    }

    if (dbResult.status === 'fulfilled' && dbResult.value.data.connected) {
      setDatabase({
        state: 'ok',
        message: dbResult.value.message,
        data: dbResult.value.data,
      });
    } else if (dbResult.status === 'fulfilled') {
      setDatabase({
        state: dbResult.value.data.configured ? 'error' : 'warning',
        message: dbResult.value.message,
        data: dbResult.value.data,
      });
    } else {
      const reason = dbResult.reason;
      if (reason instanceof ApiClientError && reason.status === 503) {
        const payload = reason.payload as { data?: DatabaseHealthData } | undefined;
        const configured = payload?.data?.configured ?? false;
        setDatabase({
          state: configured ? 'error' : 'warning',
          message: reason.message,
          data: payload?.data,
        });
      } else {
        const msg = reason instanceof ApiClientError ? reason.message : 'Database check failed';
        setDatabase({ state: 'error', message: msg });
      }
    }

    setLastChecked(new Date().toLocaleTimeString());
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [serverResult, dbResult] = await Promise.allSettled([
        apiRequest<ServerHealthData>('/health'),
        apiRequest<DatabaseHealthData>('/health/db'),
      ]);
      if (!active) return;

      if (serverResult.status === 'fulfilled') {
        setServer({
          state: 'ok',
          message: serverResult.value.message,
          data: serverResult.value.data,
        });
      } else {
        const reason = serverResult.reason;
        setServer({
          state: 'error',
          message:
            reason instanceof ApiClientError ? reason.message : 'Unable to reach backend API',
        });
      }

      if (dbResult.status === 'fulfilled' && dbResult.value.data.connected) {
        setDatabase({
          state: 'ok',
          message: dbResult.value.message,
          data: dbResult.value.data,
        });
      } else if (dbResult.status === 'fulfilled') {
        setDatabase({
          state: dbResult.value.data.configured ? 'error' : 'warning',
          message: dbResult.value.message,
          data: dbResult.value.data,
        });
      } else {
        const reason = dbResult.reason;
        if (reason instanceof ApiClientError && reason.status === 503) {
          const payload = reason.payload as { data?: DatabaseHealthData } | undefined;
          const configured = payload?.data?.configured ?? false;
          setDatabase({
            state: configured ? 'error' : 'warning',
            message: reason.message,
            data: payload?.data,
          });
        } else {
          setDatabase({
            state: 'error',
            message: reason instanceof ApiClientError ? reason.message : 'Database check failed',
          });
        }
      }

      setLastChecked(new Date().toLocaleTimeString());
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Card aria-labelledby="system-health-heading" className="bg-card/70 shadow-xl">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle
            id="system-health-heading"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <Activity className="text-primary h-5 w-5" aria-hidden="true" />
            Live Infrastructure Status
          </CardTitle>
          <CardDescription className="mt-1">
            API Target:{' '}
            <code className="bg-muted text-foreground rounded px-1.5 py-0.5 text-xs">
              {env.apiBaseUrl}
            </code>
          </CardDescription>
        </div>
        <Button
          variant="outline"
          onClick={() => void runChecks()}
          disabled={isRefreshing}
          className="w-full sm:w-auto"
        >
          <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} aria-hidden="true" />
          {isRefreshing ? 'Checking...' : 'Re-check'}
        </Button>
      </CardHeader>

      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <StatusTile
            icon={<Server className="h-5 w-5" aria-hidden="true" />}
            title="Backend REST API"
            state={server.state}
            message={server.message}
            meta={
              server.data
                ? `${server.data.environment} • Node ${server.data.nodeVersion} • v${server.data.version}`
                : undefined
            }
          />

          <StatusTile
            icon={<Database className="h-5 w-5" aria-hidden="true" />}
            title="PostgreSQL (Supabase)"
            state={database.state}
            message={database.message}
            meta={
              database.data?.latencyMs !== undefined
                ? `Latency: ${database.data.latencyMs} ms`
                : database.data && !database.data.configured
                  ? 'Set DATABASE_URL & DIRECT_URL in Render / backend .env'
                  : undefined
            }
          />
        </div>

        {lastChecked && (
          <p className="text-muted-foreground mt-4 text-right text-xs">
            Last checked at {lastChecked}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface StatusTileProps {
  icon: React.ReactNode;
  title: string;
  state: CheckState;
  message: string;
  meta?: string;
}

function StatusTile({ icon, title, state, message, meta }: StatusTileProps) {
  const variantMap: Record<CheckState, 'secondary' | 'success' | 'warning' | 'destructive'> = {
    loading: 'secondary',
    ok: 'success',
    warning: 'warning',
    error: 'destructive',
  };

  const labels: Record<CheckState, string> = {
    loading: 'Checking',
    ok: 'Connected',
    warning: 'Needs Config',
    error: 'Disconnected',
  };

  const StateIcon =
    state === 'ok'
      ? CheckCircle2
      : state === 'warning'
        ? AlertTriangle
        : state === 'error'
          ? XCircle
          : RefreshCw;

  return (
    <div className="bg-background/70 rounded-xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-muted-foreground">{icon}</span>
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
        <Badge variant={variantMap[state]}>
          <StateIcon className={cn('h-3 w-3', state === 'loading' && 'animate-spin')} />
          {labels[state]}
        </Badge>
      </div>
      <p className="text-foreground/90 mt-3 text-sm">{message}</p>
      {meta && <p className="text-muted-foreground mt-1 text-xs">{meta}</p>}
    </div>
  );
}
