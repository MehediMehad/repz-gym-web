import type { UserRole } from '@/types/auth';

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case 'OWNER':
    case 'MANAGER':
      return '/admin';
    case 'TRAINER':
      return '/trainer';
    case 'MEMBER':
      return '/member';
  }
}

/**
 * Prevents open redirects by allowing only relative internal paths starting with a single '/'.
 */
export function getSafeNextPath(nextParam: string | null | undefined, fallback: string): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}
