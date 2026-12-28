import Link from 'next/link';
import { Dumbbell, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PublicNavbar() {
  return (
    <header className="bg-background/85 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="bg-primary/15 text-primary ring-primary/30 flex h-9 w-9 items-center justify-center rounded-lg ring-1">
            <Dumbbell className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight">Repz Gym</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm md:flex">
          <Link href="/#facilities" className="text-muted-foreground hover:text-foreground">
            Facilities
          </Link>
          <Link href="/#plans" className="text-muted-foreground hover:text-foreground">
            Plans
          </Link>
          <Link href="/#trainers" className="text-muted-foreground hover:text-foreground">
            Trainers
          </Link>
          <Link href="/#faq" className="text-muted-foreground hover:text-foreground">
            FAQ
          </Link>
          <Link href="/#contact" className="text-muted-foreground hover:text-foreground">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Login</span>
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/join">Join Now</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
