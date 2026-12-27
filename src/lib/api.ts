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

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, timeoutMs = 10_000, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  try {
    const response = await fetch(url, {
      ...rest,
      cache: rest.cache ?? 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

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
