import Link from 'next/link';
import { Dumbbell } from 'lucide-react';

export function PublicFooter() {
  const year = new Date().getUTCFullYear();

  return (
    <footer className="border-t py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 text-sm sm:flex-row">
        <div className="flex items-center gap-2">
          <Dumbbell className="text-primary h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">Repz Gym</span>
          <span className="text-muted-foreground">© {year}</span>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-5">
          <Link href="/#plans" className="hover:text-foreground">
            Plans
          </Link>
          <Link href="/join" className="hover:text-foreground">
            Join Now
          </Link>
          <Link href="/login" className="hover:text-foreground">
            Member Login
          </Link>
          <Link href="/status" className="hover:text-foreground">
            System Status
          </Link>
        </div>
      </div>
    </footer>
  );
}
