'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Dumbbell, LogOut } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface NavItem {
  href: string;
  label: string;
}

interface DashboardShellProps {
  title: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function DashboardShell({ title, navItems, children }: DashboardShellProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-card/40 border-b md:min-h-screen md:w-64 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex h-16 items-center gap-2.5 border-b px-5">
          <div className="bg-primary/15 text-primary ring-primary/30 flex h-8 w-8 items-center justify-center rounded-lg ring-1">
            <Dumbbell className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">Repz Gym</p>
            <p className="text-muted-foreground text-xs">{title}</p>
          </div>
        </div>

        <nav
          aria-label="Dashboard navigation"
          className="flex gap-1 overflow-x-auto p-3 md:flex-col"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'bg-primary/15 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/85 sticky top-0 z-10 flex h-16 items-center justify-between border-b px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <p className="truncate text-sm font-medium">{user?.fullName}</p>
            {user && <Badge variant="success">{user.role}</Badge>}
          </div>
          <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </Button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
