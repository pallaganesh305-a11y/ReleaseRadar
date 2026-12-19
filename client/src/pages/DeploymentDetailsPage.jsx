import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AlertTriangle,
  GitCommit,
  Clock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { deploymentService } from '../services/deploymentService';
import { authService } from '../services/authService';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import { DeploymentStatusModal } from '../components/modals/DeploymentStatusModal';
import { IncidentModal } from '../components/modals/IncidentModal';
import { VALID_DEPLOYMENT_TRANSITIONS } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function DeploymentDetailsPage() {
  const { id } = useParams();
  const [deployment, setDeployment] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [incidentModalOpen, setIncidentModalOpen] = useState(false);

  const fetchDetails = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await deploymentService.getById(id);
      setDeployment(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
    authService
      .listUsers()
      .then(setUsers)
      .catch(() => {});
  }, [fetchDetails]);

  if (loading) return <LoadingState message="Loading deployment details..." />;
  if (error) return <ErrorState message={error} onRetry={fetchDetails} />;
  if (!deployment) return null;

  const allowedNext = VALID_DEPLOYMENT_TRANSITIONS[deployment.status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/deployments"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Deployments
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold text-zinc-100">
              {deployment.application?.name} <span className="font-mono">{deployment.version}</span>
            </h2>
            <Badge label={deployment.environment} />
            <Badge label={deployment.status} showDot />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allowedNext.length > 0 && (
            <Button variant="primary" onClick={() => setStatusModalOpen(true)}>
              <RefreshCw className="h-4 w-4" />
              Transition Status
            </Button>
          )}
          {deployment.status === 'Failed' && (
            <Button variant="danger" onClick={() => setIncidentModalOpen(true)}>
              <AlertTriangle className="h-4 w-4" />
              Create Linked Incident
            </Button>
          )}
        </div>
      </div>

      {/* Failure Banner with CTA */}
      {deployment.status === 'Failed' && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Deployment Failed
            </div>
            <p className="text-sm text-rose-200/90">{deployment.failureReason}</p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setIncidentModalOpen(true)}>
            Report Linked Incident
          </Button>
        </div>
      )}

      {/* Metadata & Lifecycle Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 space-y-5">
          <CardHeader title="Release Metadata" />
          <p className="text-sm text-zinc-300 leading-relaxed">{deployment.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-zinc-800/80 pt-4 text-xs">
            <div>
              <span className="text-zinc-500 block">Application</span>
              <Link
                to={`/applications/${deployment.application?._id}`}
                className="mt-1 inline-block font-medium text-indigo-400 hover:text-indigo-300"
              >
                {deployment.application?.name}
              </Link>
            </div>
            <div>
              <span className="text-zinc-500 block">Commit ID</span>
              <span className="mt-1 inline-flex items-center gap-1.5 font-mono text-zinc-200">
                <GitCommit className="h-3.5 w-3.5 text-zinc-500" />
                {deployment.commitId}
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block">Initiated By</span>
              <span className="mt-1 block font-medium text-zinc-200">
                {deployment.deployedBy?.name} ({deployment.deployedBy?.role})
              </span>
            </div>
            <div>
              <span className="text-zinc-500 block">Created At</span>
              <span className="mt-1 block text-zinc-300">{formatDateTime(deployment.createdAt)}</span>
            </div>
            <div>
              <span className="text-zinc-500 block">Started At</span>
              <span className="mt-1 block text-zinc-300">{formatDateTime(deployment.startedAt)}</span>
            </div>
            <div>
              <span className="text-zinc-500 block">Completed At</span>
              <span className="mt-1 block text-zinc-300">
                {formatDateTime(deployment.completedAt)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Status History" subtitle="Validated lifecycle transitions" className="mb-4" />
          <div className="space-y-4">
            {deployment.statusHistory?.map((entry, idx) => (
              <div key={idx} className="relative pl-5 border-l border-zinc-800">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-[#111318]" />
                <div className="flex items-center justify-between gap-2">
                  <Badge label={entry.status} />
                  <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(entry.changedAt)}
                  </span>
                </div>
                {entry.note && <p className="mt-1.5 text-xs text-zinc-300">{entry.note}</p>}
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  By {entry.changedBy?.name || 'System'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Linked Incidents */}
      <Card padding={false}>
        <div className="border-b border-zinc-800/80 px-5 py-4">
          <CardHeader
            title="Linked Incidents"
            subtitle="Incidents directly tied to this deployment record"
          />
        </div>
        {deployment.linkedIncidents?.length === 0 ? (
          <div className="flex items-center justify-center gap-2 p-8 text-xs text-zinc-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-500/70" />
            No incidents linked to this deployment.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/70">
            {deployment.linkedIncidents.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-900/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">{inc.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Assigned to: {inc.assignedTo?.name || 'Unassigned'} • Reported{' '}
                    {formatDateTime(inc.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge label={inc.severity} />
                  <Badge label={inc.status} showDot />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <DeploymentStatusModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        deployment={deployment}
        onSuccess={() => fetchDetails(true)}
      />

      <IncidentModal
        isOpen={incidentModalOpen}
        onClose={() => setIncidentModalOpen(false)}
        applications={deployment.application ? [deployment.application] : []}
        users={users}
        linkedDeployment={deployment}
        onSuccess={() => fetchDetails(true)}
      />
    </div>
  );
}
