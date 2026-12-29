'use client';

import { ErrorState } from '@/components/shared/ErrorState';

export default function MemberError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-12">
      <ErrorState
        title="Unable to load your portal"
        message={error.message || 'An unexpected error occurred. Please try again.'}
        onRetry={reset}
      />
    </div>
  );
}
