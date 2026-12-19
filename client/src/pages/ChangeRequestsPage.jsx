import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, GitPullRequest, ShieldCheck, ShieldAlert } from 'lucide-react';
import { changeRequestService } from '../services/changeRequestService';
import { applicationService } from '../services/applicationService';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { ChangeRequestModal } from '../components/modals/ChangeRequestModal';
import { ReviewChangeRequestModal } from '../components/modals/ReviewChangeRequestModal';
import { CHANGE_REQUEST_STATUSES, ENVIRONMENTS } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function ChangeRequestsPage() {
  const { isAdmin } = useAuth();
  const [requests, setRequests] = useState([]);
  const [applications, setApplications] = useState([]);
  const [meta, setMeta] = useState(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [envFilter, setEnvFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);

  const fetchChangeRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await changeRequestService.list({
        page,
        limit: 10,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(envFilter ? { targetEnvironment: envFilter } : {}),
      });
      setRequests(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, envFilter]);

  useEffect(() => {
    fetchChangeRequests();
  }, [fetchChangeRequests]);

  useEffect(() => {
    applicationService
      .list({ limit: 100 })
      .then((res) => setApplications(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Change Requests</h2>
          <p className="text-xs text-zinc-400">
            Submit release or configuration change proposals. Only Admins can approve or reject.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Submit Change Request
        </Button>
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-[#111318] px-4 py-3 text-xs text-zinc-400">
          <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            Signed in as <strong>Developer</strong>. You can submit change requests, while Admin
            role authorization is required to approve or reject requests.
          </span>
        </div>
      )}

      <Card className="p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search change requests..."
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
            {CHANGE_REQUEST_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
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
            <option value="">All Target Environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading change requests..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchChangeRequests} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={GitPullRequest}
          title="No change requests found"
          description="Submit a change request to document planned production or staging modifications."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Submit Change Request
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((cr) => (
            <Card key={cr._id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-100">{cr.title}</h3>
                    <Badge label={cr.targetEnvironment} />
                    <Badge label={cr.status} showDot />
                  </div>
                  <p className="text-xs text-zinc-400">
                    Application: <strong className="text-zinc-200">{cr.application?.name}</strong> •
                    Requested by <strong className="text-zinc-200">{cr.requestedBy?.name}</strong> •{' '}
                    {formatDateTime(cr.createdAt)}
                  </p>
                </div>

                {cr.status === 'Pending' && isAdmin && (
                  <Button variant="primary" size="sm" onClick={() => setReviewTarget(cr)}>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Review Request
                  </Button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
                  <span className="block font-medium text-zinc-400 mb-1">Requested Changes</span>
                  <p className="text-zinc-200 leading-relaxed">{cr.requestedChanges}</p>
                </div>
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
                  <span className="block font-medium text-zinc-400 mb-1">Reason</span>
                  <p className="text-zinc-200 leading-relaxed">{cr.reason}</p>
                </div>
              </div>

              {cr.status !== 'Pending' && cr.approvalDetails?.approver && (
                <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-xs text-zinc-300 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-zinc-100">{cr.approvalDetails.decision}</strong> by{' '}
                    {cr.approvalDetails.approver.name}
                    {cr.approvalDetails.comment ? ` — "${cr.approvalDetails.comment}"` : ''}
                  </div>
                  <span className="text-zinc-500">
                    {formatDateTime(cr.approvalDetails.decidedAt)}
                  </span>
                </div>
              )}
            </Card>
          ))}
          <Card padding={false}>
            <Pagination meta={meta} onPageChange={setPage} />
          </Card>
        </div>
      )}

      <ChangeRequestModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        applications={applications}
        onSuccess={fetchChangeRequests}
      />

      <ReviewChangeRequestModal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        changeRequest={reviewTarget}
        onSuccess={fetchChangeRequests}
      />
    </div>
  );
}
