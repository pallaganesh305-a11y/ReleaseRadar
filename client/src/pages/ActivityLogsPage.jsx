import { useCallback, useEffect, useState } from 'react';
import { Search, ScrollText, Lock } from 'lucide-react';
import { auditLogService } from '../services/auditLogService';
import { useDebounce } from '../hooks/useDebounce';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { AUDIT_ENTITY_TYPES } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [entityType, setEntityType] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditLogService.list({
        page,
        limit: 15,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(entityType ? { entityType } : {}),
      });
      setLogs(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, entityType]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Activity &amp; Audit Logs</h2>
          <p className="text-xs text-zinc-400">
            Immutable backend-generated ledger of authentication, release, incident, and approval
            actions.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111318] px-3 py-1.5 text-xs text-zinc-400">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          Read-only audit trail
        </div>
      </div>

      <Card className="p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-2xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search audit description or action..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Entity Types</option>
            {AUDIT_ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading audit log ledger..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit events found"
          description="Audit events appear automatically as users perform operations across the platform."
        />
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800/80 bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-3.5 text-xs text-zinc-400 whitespace-nowrap font-mono">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-medium text-zinc-200 block">
                        {log.user?.name || 'System'}
                      </span>
                      <span className="text-zinc-500">{log.user?.role}</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="rounded border border-zinc-700/80 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-indigo-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge label={log.entityType} variant="neutral" />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-300 max-w-md">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </Card>
      )}
    </div>
  );
}
