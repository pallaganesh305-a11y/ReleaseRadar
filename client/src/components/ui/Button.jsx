import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-indigo-600 text-white hover:bg-indigo-500 border border-indigo-500/50 shadow-sm shadow-indigo-950/50',
  secondary:
    'bg-zinc-800/90 text-zinc-100 hover:bg-zinc-700/80 border border-zinc-700',
  outline:
    'bg-transparent text-zinc-200 hover:bg-zinc-800/70 border border-zinc-700/80',
  danger:
    'bg-rose-600/90 text-white hover:bg-rose-500 border border-rose-500/40',
  success:
    'bg-emerald-600/90 text-white hover:bg-emerald-500 border border-emerald-500/40',
  ghost:
    'bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60 border border-transparent',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-sm',
  lg: 'h-10 px-5 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:ring-offset-2 focus:ring-offset-[#09090b] disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
