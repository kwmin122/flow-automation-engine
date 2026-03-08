'use client';
import { useEffect } from 'react';
import Link from 'next/link';

export default function ExecutionsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Executions error:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="bg-error-light border border-error-red/20 rounded-card p-8 max-w-md text-center">
        <h2 className="font-title text-xl font-semibold text-error-red mb-2">Failed to load executions</h2>
        <p className="text-sm text-secondary mb-4">{error.message}</p>
        <div className="flex gap-3 justify-center">
          <button onClick={reset} className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
            Retry
          </button>
          <Link href="/" className="px-5 py-2.5 bg-cream border border-border text-sm font-medium rounded-badge hover:bg-white">
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
