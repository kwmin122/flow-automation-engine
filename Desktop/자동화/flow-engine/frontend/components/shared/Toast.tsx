'use client';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  const colors = {
    success: 'bg-sage text-white',
    error: 'bg-error-red text-white',
    info: 'bg-primary text-white',
  };
  return (
    <div className={`${colors[type]} px-4 py-3 rounded-badge shadow-lg flex items-center gap-3`}>
      <span className="font-body text-sm">{message}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100">✕</button>
    </div>
  );
}
