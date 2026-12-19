import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, AlertOctagon, ArrowUpRight, Link2 } from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { applicationService } from '../services/applicationService';
import { authService } from '../services/authService';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { IncidentModal } from '../components/modals/IncidentModal';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [appFilter, setAppFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await incidentService.list({
        page,
        limit: 10,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(severityFilter ? { severity: severityFilter } : {}),
        ...(appFilter ? { application: appFilter } : {}),
      });
      setIncidents(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, severityFilter, appFilter]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    applicationService
      .list({ limit: 100 })
      .then((res) => setApplications(res.items))
      .catch(() => {});
    authService
      .listUsers()
      .then(setUsers)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Incident Management</h2>
          <p className="text-xs text-zinc-400">
            Track service incidents, deployment failures, developer assignments, and resolutions.
          </p>
        </div>
        <Button variant="danger" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Report Incident
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search incidents..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {INCIDENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Severities</option>
            {INCIDENT_SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            value={appFilter}
            onChange={(e) => {
              setAppFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Applications</option>
            {applications.map((app) => (
              <option key={app._id} value={app._id}>
                {app.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading incidents..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchIncidents} />
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title="No incidents found"
          description="No incident records match your current filters."
          action={
            <Button variant="danger" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Report Incident
            </Button>
          }
        />
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800/80 bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Incident</th>
                  <th className="px-4 py-3 font-medium">Application</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Assignee</th>
                  <th className="px-4 py-3 font-medium">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {incidents.map((inc) => (
                  <tr key={inc._id} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-medium text-zinc-100 hover:text-indigo-300 inline-flex items-center gap-1"
                      >
                        {inc.title}
                        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                      {inc.deployment && (
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                          <Link2 className="h-3 w-3 text-indigo-400" />
                          <span>
                            Linked to{' '}
                            <span className="font-mono text-zinc-300">
                              {inc.deployment.version}
                            </span>{' '}
                            ({inc.deployment.environment})
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-300">
                      {inc.application?.name || 'Application'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge label={inc.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge label={inc.status} showDot />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-300">
                      {inc.assignedTo?.name || (
                        <span className="text-zinc-500">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-400 whitespace-nowrap">
                      {formatDateTime(inc.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </Card>
      )}

      <IncidentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        applications={applications}
        users={users}
        onSuccess={fetchIncidents}
      />
    </div>
  );
}
