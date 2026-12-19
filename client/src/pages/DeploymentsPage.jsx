import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Rocket, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { deploymentService } from '../services/deploymentService';
import { applicationService } from '../services/applicationService';
import { authService } from '../services/authService';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { DeploymentModal } from '../components/modals/DeploymentModal';
import { DeploymentStatusModal } from '../components/modals/DeploymentStatusModal';
import { IncidentModal } from '../components/modals/IncidentModal';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS, VALID_DEPLOYMENT_TRANSITIONS } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function DeploymentsPage() {
  const [deployments, setDeployments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [appFilter, setAppFilter] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [incidentDeployment, setIncidentDeployment] = useState(null);

  const fetchDeployments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await deploymentService.list({
        page,
        limit: 10,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(appFilter ? { application: appFilter } : {}),
        ...(envFilter ? { environment: envFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setDeployments(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, appFilter, envFilter, statusFilter]);

  useEffect(() => {
    fetchDeployments();
  }, [fetchDeployments]);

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
          <h2 className="text-lg font-semibold text-zinc-100">Deployment Ledger</h2>
          <p className="text-xs text-zinc-400">
            Track simulated software releases, enforce valid status transitions, and triage failures.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Deployment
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
              placeholder="Search version, commit, notes..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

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

          <select
            value={envFilter}
            onChange={(e) => {
              setEnvFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {DEPLOYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading deployments..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDeployments} />
      ) : deployments.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No deployment records match your filters"
          description="Create a deployment record to begin tracking release statuses."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Deployment
            </Button>
          }
        />
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800/80 bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Application &amp; Version</th>
                  <th className="px-4 py-3 font-medium">Environment</th>
                  <th className="px-4 py-3 font-medium">Commit</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Deployed By</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {deployments.map((dep) => {
                  const canTransition =
                    (VALID_DEPLOYMENT_TRANSITIONS[dep.status] || []).length > 0;
                  return (
                    <tr key={dep._id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/deployments/${dep._id}`}
                          className="font-medium text-zinc-100 hover:text-indigo-300 inline-flex items-center gap-1"
                        >
                          {dep.application?.name || 'Application'}
                          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
                        </Link>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                          <span className="font-mono text-zinc-300">{dep.version}</span>
                          <span className="truncate max-w-[220px] text-zinc-500">
                            {dep.description}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge label={dep.environment} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">
                        {dep.commitId}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge label={dep.status} showDot />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-300">
                        {dep.deployedBy?.name || 'Engineer'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-400 whitespace-nowrap">
                        {formatDateTime(dep.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canTransition && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStatusTarget(dep)}
                            >
                              Update Status
                            </Button>
                          )}
                          {dep.status === 'Failed' && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setIncidentDeployment(dep)}
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Create Incident
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </Card>
      )}

      <DeploymentModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        applications={applications}
        onSuccess={fetchDeployments}
      />

      <DeploymentStatusModal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        deployment={statusTarget}
        onSuccess={fetchDeployments}
      />

      <IncidentModal
        isOpen={Boolean(incidentDeployment)}
        onClose={() => setIncidentDeployment(null)}
        applications={applications}
        users={users}
        linkedDeployment={incidentDeployment}
        onSuccess={fetchDeployments}
      />
    </div>
  );
}
