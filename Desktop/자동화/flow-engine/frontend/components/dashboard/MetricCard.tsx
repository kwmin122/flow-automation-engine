'use client';
import { useRouter } from 'next/navigation';

interface MetricCardProps {
  icon: string;
  iconColor: string;
  value: string | number;
  label: string;
  trend?: string;
  trendColor?: string;
  href: string;
}

export function MetricCard({ icon, iconColor, value, label, trend, trendColor, href }: MetricCardProps) {
  const router = useRouter();
  return (
    <div
      onClick={() => router.push(href)}
      className="bg-white rounded-card border border-border p-6 flex-1 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className={`w-10 h-10 rounded-badge ${iconColor} flex items-center justify-center text-lg mb-3`}>
        {icon}
      </div>
      <div className="font-title text-4xl font-bold text-primary">{value}</div>
      <div className="font-body text-sm text-secondary mt-1">{label}</div>
      {trend && (
        <div className={`font-body text-xs mt-1 ${trendColor || 'text-sage'}`}>{trend}</div>
      )}
    </div>
  );
}
