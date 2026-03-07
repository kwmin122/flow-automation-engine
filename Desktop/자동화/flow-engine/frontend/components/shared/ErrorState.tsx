interface ErrorStateProps { message: string; onRetry?: () => void; }

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-error-light flex items-center justify-center mb-4">
        <span className="text-2xl text-error-red">!</span>
      </div>
      <p className="text-error-red font-body text-sm mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-badge hover:opacity-90">Retry</button>
      )}
    </div>
  );
}
