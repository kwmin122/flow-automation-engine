import Link from 'next/link';

interface EmptyStateProps { message: string; actionLabel?: string; actionHref?: string; }

export function EmptyState({ message, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-cream flex items-center justify-center mb-4">
        <span className="text-2xl text-muted">&#8709;</span>
      </div>
      <p className="text-secondary font-body text-sm mb-4">{message}</p>
      {actionLabel && actionHref && (
        <Link href={actionHref} className="px-4 py-2 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">{actionLabel}</Link>
      )}
    </div>
  );
}
