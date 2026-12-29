import Link from 'next/link';
import { Dumbbell, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <div className="bg-primary/15 text-primary ring-primary/30 mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ring-1">
        <Dumbbell className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-primary font-mono text-sm font-semibold">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground mt-2 max-w-md text-sm">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
      </Button>
    </div>
  );
}
