import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Plus, Rocket } from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import { DeploymentModal } from '../components/modals/DeploymentModal';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function ApplicationDetailsPage() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deployModalOpen, setDeployModalOpen] = useState(false);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await applicationService.getById(id);
      setApp(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  if (loading) return <LoadingState message="Loading application details..." />;
  if (error) return <ErrorState message={error} onRetry={fetchDetails} />;
  if (!app) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/applications"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
          </Link>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-zinc-100">{app.name}</h2>
            <a
              href={app.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-zinc-700"
            >
              Repository <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <Button onClick={() => setDeployModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Deployment
        </Button>
      </div>

      {/* Overview Card */}
      <Card>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Description</p>
            <p className="text-sm text-zinc-300 leading-relaxed">{app.description}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {app.techStack.map((tech) => (
                <Badge key={tech} label={tech} variant="neutral" />
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-zinc-800 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Owner</span>
              <span className="font-medium text-zinc-200">{app.owner?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Total Deployments</span>
              <span className="font-mono font-medium text-zinc-200">
                {app.stats?.deploymentCount ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Total Incidents</span>
              <span className="font-mono font-medium text-zinc-200">
                {app.stats?.incidentCount ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Created</span>
              <span className="text-zinc-300">{formatDateTime(app.createdAt)}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Environment Matrix */}
      <div>
        <h3 className="text-sm font-semibold text-zinc-200 mb-3">
          Simulated Environment Statuses
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {app.environments?.map((env) => (
            <Card key={env._id}>
              <div className="flex items-center justify-between">
                <Badge label={env.name} />
                <Badge label={env.deploymentStatus} showDot />
              </div>
              <div className="mt-4 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Current Version</span>
                  <span className="font-mono font-medium text-zinc-200">{env.currentVersion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Last Deployed</span>
                  <span className="text-zinc-400">{formatDateTime(env.lastDeployedAt)}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Deployments & Incidents */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding={false}>
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <CardHeader title="Recent Deployments" />
          </div>
          {app.recentDeployments?.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No deployments recorded for this application yet.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {app.recentDeployments.map((dep) => (
                <Link
                  key={dep._id}
                  to={`/deployments/${dep._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-zinc-900/50 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Rocket className="h-3.5 w-3.5 text-zinc-500" />
                      <span className="font-mono text-sm font-medium text-zinc-200">
                        {dep.version}
                      </span>
                      <Badge label={dep.environment} />
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">{formatDateTime(dep.createdAt)}</p>
                  </div>
                  <Badge label={dep.status} showDot />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card padding={false}>
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <CardHeader title="Recent Incidents" />
          </div>
          {app.recentIncidents?.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No incidents recorded for this application.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {app.recentIncidents.map((inc) => (
                <Link
                  key={inc._id}
                  to={`/incidents/${inc._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-200">{inc.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Assignee: {inc.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge label={inc.severity} />
                    <Badge label={inc.status} showDot />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <DeploymentModal
        isOpen={deployModalOpen}
        onClose={() => setDeployModalOpen(false)}
        applications={[app]}
        defaultApplicationId={app._id}
        onSuccess={fetchDetails}
      />
    </div>
  );
}
