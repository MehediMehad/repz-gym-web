import { Suspense } from 'react';
import Link from 'next/link';
import { Dumbbell } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <div className="bg-primary/15 text-primary ring-primary/30 flex h-10 w-10 items-center justify-center rounded-xl ring-1">
          <Dumbbell className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="text-xl font-bold tracking-tight">Repz Gym</span>
      </Link>

      <Suspense
        fallback={
          <div className="text-muted-foreground text-sm" aria-live="polite">
            Loading sign-in form...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
