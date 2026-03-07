import { STATUS_COLORS } from '@/lib/constants';

interface StatusBadgeProps { status: string; }

export function StatusBadge({ status }: StatusBadgeProps) {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.QUEUED;
  return (
    <span className={`${colors.bg} ${colors.text} px-3 py-1 rounded-badge text-xs font-medium`}>
      {status}
    </span>
  );
}
