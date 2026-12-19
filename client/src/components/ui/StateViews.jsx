import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ message = 'Loading records...' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-[#111318] py-16 px-4 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
      <p className="mt-3 text-sm text-zinc-400">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-[#111318]/60 py-14 px-6 text-center">
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-zinc-200">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-zinc-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-rose-500/20 bg-rose-950/10 py-12 px-6 text-center">
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-rose-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-rose-200">Unable to retrieve data</h3>
      <p className="mt-1 max-w-md text-xs text-rose-300/80">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
