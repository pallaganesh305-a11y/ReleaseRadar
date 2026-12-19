import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Server, Info, Check, Pencil } from 'lucide-react';
import { environmentService } from '../services/environmentService';
import { applicationService } from '../services/applicationService';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { ENVIRONMENTS } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function EnvironmentsPage() {
  const toast = useToast();
  const [environments, setEnvironments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [appFilter, setAppFilter] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const fetchEnvironments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await environmentService.list({
        limit: 60,
        ...(appFilter ? { application: appFilter } : {}),
        ...(envFilter ? { name: envFilter } : {}),
      });
      setEnvironments(res.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [appFilter, envFilter]);

  useEffect(() => {
    fetchEnvironments();
  }, [fetchEnvironments]);

  useEffect(() => {
    applicationService
      .list({ limit: 100 })
      .then((res) => setApplications(res.items))
      .catch(() => {});
  }, []);

  const handleSaveNotes = async (envId) => {
    setSavingNotes(true);
    try {
      await environmentService.updateNotes(envId, notesDraft);
      toast.success('Environment notes saved.');
      setEditingId(null);
      fetchEnvironments();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">Environments Matrix</h2>
        <p className="text-xs text-zinc-400">
          Simulated deployment targets across Development, Staging, and Production.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3 text-xs text-zinc-300">
        <Info className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
        <span>
          Environment states are derived from recorded ReleaseRadar deployments in MongoDB and
          represent simulated release tracking rather than live AWS, Azure, or production host
          telemetry.
        </span>
      </div>

      <Card className="p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-xl">
          <select
            value={appFilter}
            onChange={(e) => setAppFilter(e.target.value)}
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
            onChange={(e) => setEnvFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading environment records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchEnvironments} />
      ) : environments.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No environments found"
          description="Register an application to automatically initialize Development, Staging, and Production environment records."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {environments.map((env) => (
            <Card key={env._id} className="flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge label={env.name} />
                  <Badge label={env.deploymentStatus} showDot />
                </div>

                <Link
                  to={`/applications/${env.application?._id}`}
                  className="mt-3 block text-base font-semibold text-zinc-100 hover:text-indigo-300"
                >
                  {env.application?.name || 'Application'}
                </Link>

                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Current Version</span>
                    <span className="font-mono font-medium text-zinc-200">
                      {env.currentVersion}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Last Deployment</span>
                    <span className="text-zinc-300">{formatDateTime(env.lastDeployedAt)}</span>
                  </div>
                  {env.lastDeployment && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Commit / Record</span>
                      <Link
                        to={`/deployments/${env.lastDeployment._id}`}
                        className="font-mono text-indigo-400 hover:text-indigo-300"
                      >
                        {env.lastDeployment.commitId}
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-zinc-800/80 pt-3">
                {editingId === env._id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Environment configuration notes..."
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        loading={savingNotes}
                        onClick={() => handleSaveNotes(env._id)}
                      >
                        <Check className="h-3 w-3" /> Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-zinc-400">
                      {env.notes || 'No environment notes'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(env._id);
                        setNotesDraft(env.notes || '');
                      }}
                      className="shrink-0 rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                      title="Edit notes"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
