const VARIANT_STYLES = {
  // Deployment & Environment statuses
  Successful: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Failed: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  Pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'In Progress': 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  'Rolled Back': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'Not Deployed': 'bg-zinc-800 text-zinc-400 border-zinc-700',

  // Incident statuses
  Open: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  Investigating: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  Resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Closed: 'bg-zinc-800 text-zinc-300 border-zinc-700',

  // Severity
  Low: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  Medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  High: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',

  // Change requests
  Approved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/20',

  // Environments
  Development: 'bg-zinc-800/80 text-zinc-300 border-zinc-700',
  Staging: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
  Production: 'bg-amber-500/10 text-amber-300 border-amber-500/20',

  // Roles
  Admin: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Developer: 'bg-zinc-800 text-zinc-300 border-zinc-700',

  neutral: 'bg-zinc-800 text-zinc-300 border-zinc-700',
};

const DOT_STYLES = {
  Successful: 'bg-emerald-400',
  Approved: 'bg-emerald-400',
  Resolved: 'bg-emerald-400',
  Failed: 'bg-rose-400',
  Rejected: 'bg-rose-400',
  Open: 'bg-rose-400',
  Critical: 'bg-rose-400',
  Pending: 'bg-amber-400',
  Medium: 'bg-amber-400',
  High: 'bg-orange-400',
  'In Progress': 'bg-sky-400 animate-pulse',
  Investigating: 'bg-sky-400 animate-pulse',
  'Rolled Back': 'bg-purple-400',
};

export function Badge({ label, variant, showDot = false, className = '' }) {
  const key = variant || label;
  const style = VARIANT_STYLES[key] || VARIANT_STYLES.neutral;
  const dot = DOT_STYLES[key];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight ${style} ${className}`}
    >
      {showDot && dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      {label}
    </span>
  );
}
