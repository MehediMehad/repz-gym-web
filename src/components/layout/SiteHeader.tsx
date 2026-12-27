import { Dumbbell } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function SiteHeader() {
  return (
    <header className="bg-background/85 sticky top-0 z-10 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="bg-primary/15 text-primary ring-primary/30 flex h-9 w-9 items-center justify-center rounded-lg ring-1">
            <Dumbbell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-foreground text-sm font-semibold tracking-tight">Repz Gym</p>
            <p className="text-muted-foreground text-xs">Management &amp; Automation</p>
          </div>
        </div>
        <Badge variant="success" className="px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          Phase 0 Live Foundation
        </Badge>
      </div>
    </header>
  );
}
