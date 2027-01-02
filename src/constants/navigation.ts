import type { NavItem } from '@/components/layout/DashboardShell';
import type { UserRole } from '@/types/auth';

export const ADMIN_BASE_NAV_ITEMS: readonly NavItem[] = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/attendance', label: 'Attendance' },
  { href: '/admin/members', label: 'Members' },
  { href: '/admin/inactive-members', label: 'Inactive Members' },
  { href: '/admin/plans', label: 'Plans' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/freeze', label: 'Freeze Requests' },
  { href: '/admin/trainers', label: 'Trainers' },
  { href: '/admin/schedule', label: 'Schedule' },
  { href: '/admin/workouts', label: 'Workouts' },
  { href: '/admin/diets', label: 'Diet Plans' },
  { href: '/admin/announcements', label: 'Announcements' },
  { href: '/admin/expenses', label: 'Expenses' },
];

export const ADMIN_OWNER_NAV_ITEMS: readonly NavItem[] = [
  { href: '/admin/team', label: 'Team & Members' },
  { href: '/admin/settings', label: 'Gym & Payment Settings' },
];

export function getAdminNavItems(role?: UserRole): NavItem[] {
  const profileItem: NavItem = { href: '/admin/profile', label: 'Profile & Password' };
  if (role === 'OWNER') {
    return [...ADMIN_BASE_NAV_ITEMS, ...ADMIN_OWNER_NAV_ITEMS, profileItem];
  }
  return [...ADMIN_BASE_NAV_ITEMS, profileItem];
}

export const MEMBER_NAV_ITEMS: readonly NavItem[] = [
  { href: '/member', label: 'Overview' },
  { href: '/member/progress', label: 'My Progress' },
  { href: '/member/workout', label: 'My Workout' },
  { href: '/member/diet', label: 'My Diet' },
  { href: '/member/sessions', label: 'PT Sessions' },
  { href: '/member/payments', label: 'Payments & Renew' },
  { href: '/member/expenses', label: 'My Expenses' },
  { href: '/member/freeze', label: 'Freeze Request' },
  { href: '/member/attendance', label: 'Attendance' },
  { href: '/member/notices', label: 'Notices' },
  { href: '/member/profile', label: 'Profile & Password' },
];

export const TRAINER_NAV_ITEMS: readonly NavItem[] = [
  { href: '/trainer', label: 'My Workspace' },
  { href: '/trainer/members', label: 'My Members' },
  { href: '/trainer/schedule', label: 'Schedule' },
  { href: '/trainer/summary', label: 'Session Summary' },
  { href: '/trainer/workouts', label: 'Workouts' },
  { href: '/trainer/diets', label: 'Diet Plans' },
  { href: '/trainer/notices', label: 'Notices' },
  { href: '/trainer/profile', label: 'Profile & Password' },
];
