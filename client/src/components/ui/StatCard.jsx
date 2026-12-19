export function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo' }) {
  const accentColors = {
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    sky: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  };

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111318] p-4 transition-colors hover:border-zinc-700/80">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`rounded-lg border p-2 ${accentColors[accent] || accentColors.indigo}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {subtitle && <p className="mt-2 text-xs text-zinc-500">{subtitle}</p>}
    </div>
  );
}
