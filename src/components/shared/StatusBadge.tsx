import { Badge } from '@/components/ui/badge';

type StatusBadgeVariant = 'default' | 'brand' | 'secondary' | 'destructive' | 'success' | 'warning';

const STATUS_STYLE_MAP: Record<string, { variant: StatusBadgeVariant; label: string }> = {
  ACTIVE: { variant: 'success', label: 'ACTIVE' },
  CONFIRMED: { variant: 'success', label: 'CONFIRMED' },
  CHECKED_IN: { variant: 'success', label: 'CHECKED IN' },
  CHECKED_OUT: { variant: 'success', label: 'CHECKED OUT' },
  PENDING: { variant: 'warning', label: 'PENDING' },
  PENDING_VERIFICATION: { variant: 'warning', label: 'Pending' },
  ALREADY_CHECKED_IN: { variant: 'warning', label: 'Already Checked In' },
  EXPIRED: { variant: 'destructive', label: 'EXPIRED' },
  REJECTED: { variant: 'destructive', label: 'REJECTED' },
  ARCHIVED: { variant: 'destructive', label: 'ARCHIVED' },
  CANCELLED: { variant: 'destructive', label: 'CANCELLED' },
  ABSENT: { variant: 'destructive', label: 'ABSENT' },
  APPROVED: { variant: 'success', label: 'APPROVED' },
  IMPORTANT: { variant: 'warning', label: 'IMPORTANT' },
  EVENT: { variant: 'brand', label: 'EVENT' },
  INFO: { variant: 'secondary', label: 'INFO' },
  INACTIVE: { variant: 'secondary', label: 'INACTIVE' },
  OWNER: { variant: 'brand', label: 'OWNER' },
  MANAGER: { variant: 'secondary', label: 'MANAGER' },
  TRAINER: { variant: 'secondary', label: 'TRAINER' },
  MEMBER: { variant: 'secondary', label: 'MEMBER' },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  const mapped = STATUS_STYLE_MAP[normalized] ?? {
    variant: 'secondary' as const,
    label: status.replace(/_/g, ' '),
  };

  return (
    <Badge variant={mapped.variant} className={className}>
      {mapped.label}
    </Badge>
  );
}
