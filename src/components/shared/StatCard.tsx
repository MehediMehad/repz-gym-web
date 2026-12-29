import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type StatTone = 'default' | 'primary' | 'success' | 'warning' | 'danger';

const TONE_CLASS: Record<StatTone, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  success: 'text-emerald-400',
  warning: 'text-amber-400',
  danger: 'text-destructive',
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  tone?: StatTone;
  className?: string;
}

export function StatCard({ label, value, icon, tone = 'default', className }: StatCardProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          {icon}
          <span>{label}</span>
        </CardDescription>
        <CardTitle className={cn('text-2xl font-bold', TONE_CLASS[tone])}>{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}
