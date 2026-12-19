import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { STATUS_COLORS } from '../../utils/constants';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: item.payload.color }}
        />
        <span className="font-medium text-zinc-200">{item.name}:</span>
        <span className="font-mono font-semibold text-zinc-100">{item.value}</span>
      </div>
    </div>
  );
}

export function StatusDistributionChart({ data = [] }) {
  const nonZero = data
    .filter((d) => d.count > 0)
    .map((d) => ({
      ...d,
      color: STATUS_COLORS[d.status] || '#71717a',
    }));

  if (nonZero.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-zinc-500">
        No deployment status data recorded yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 h-64">
      <div className="h-52 w-full sm:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={nonZero}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={78}
              paddingAngle={3}
              stroke="none"
            >
              {nonZero.map((entry) => (
                <Cell key={entry.status} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="w-full sm:w-1/2 space-y-2.5 px-2">
        {data.map((item) => (
          <div key={item.status} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[item.status] || '#71717a' }}
              />
              <span className="text-zinc-300">{item.status}</span>
            </div>
            <span className="font-mono font-medium text-zinc-200 tabular-nums">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
