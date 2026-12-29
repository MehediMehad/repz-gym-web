import { env } from '@/config/env';
import type { ApiResponse } from '@/types/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.payload = payload;
  }
}

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (err instanceof ApiClientError || err instanceof Error) {
    return err.message || fallback;
  }
  return fallback;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  skipAuthRefresh?: boolean;
}

let inFlightRefresh: Promise<boolean> | null = null;

async function attemptCookieRefresh(): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${env.apiBaseUrl}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

/**
 * Cookie-authenticated API client (HttpOnly access & refresh cookies — zero localStorage).
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, timeoutMs = 15_000, skipAuthRefresh = false, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  try {
    const response = await fetch(url, {
      ...rest,
      credentials: 'include',
      cache: rest.cache ?? 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (
      response.status === 401 &&
      !skipAuthRefresh &&
      !normalizedPath.startsWith('/auth/login') &&
      !normalizedPath.startsWith('/auth/refresh') &&
      !normalizedPath.startsWith('/auth/logout')
    ) {
      const refreshed = await attemptCookieRefresh();
      if (refreshed) {
        return apiRequest<T>(normalizedPath, {
          ...options,
          skipAuthRefresh: true,
        });
      }
    }

    const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok) {
      throw new ApiClientError(
        json?.message ?? `Request failed with status ${response.status}`,
        response.status,
        json
      );
    }

    if (!json) {
      throw new ApiClientError('Empty response from server', response.status);
    }

    return json;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError('Request timed out', 408);
    }
    throw new ApiClientError(err instanceof Error ? err.message : 'Unable to reach backend API', 0);
  } finally {
    clearTimeout(timeoutId);
  }
}
