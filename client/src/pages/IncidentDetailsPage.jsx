import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Link2,
  MessageSquarePlus,
  CheckCircle2,
  UserCheck,
  Clock,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import { VALID_INCIDENT_TRANSITIONS } from '../utils/constants';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';

export function IncidentDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assigneeId, setAssigneeId] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [resolutionInput, setResolutionInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await incidentService.getById(id);
      setIncident(data);
      setAssigneeId(data.assignedTo?._id || '');
      setResolutionInput(data.resolutionDetails || '');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIncident();
    authService
      .listUsers()
      .then(setUsers)
      .catch(() => {});
  }, [fetchIncident]);

  const handleAssign = async (nextAssignee) => {
    setAssigneeId(nextAssignee);
    try {
      const updated = await incidentService.update(id, {
        assignedTo: nextAssignee || null,
      });
      setIncident(updated);
      toast.success('Incident assignee updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (noteInput.trim().length < 2) {
      toast.error('Investigation note must be at least 2 characters.');
      return;
    }

    setSavingNote(true);
    try {
      const updated = await incidentService.addNote(id, noteInput.trim());
      setIncident(updated);
      setNoteInput('');
      toast.success('Investigation note recorded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (
      (nextStatus === 'Resolved' || nextStatus === 'Closed') &&
      !resolutionInput.trim()
    ) {
      toast.error('Please enter resolution details before resolving or closing.');
      return;
    }

    setUpdatingStatus(true);
    try {
      const updated = await incidentService.update(id, {
        status: nextStatus,
        ...(resolutionInput.trim() ? { resolutionDetails: resolutionInput.trim() } : {}),
      });
      setIncident(updated);
      toast.success(`Incident marked as ${updated.status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <LoadingState message="Loading incident details..." />;
  if (error) return <ErrorState message={error} onRetry={fetchIncident} />;
  if (!incident) return null;

  const allowedTransitions = VALID_INCIDENT_TRANSITIONS[incident.status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Incidents
          </Link>
          <h2 className="text-xl font-semibold text-zinc-100">{incident.title}</h2>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge label={incident.severity} />
            <Badge label={incident.status} showDot />
            <span className="text-xs text-zinc-400">
              Application:{' '}
              <Link
                to={`/applications/${incident.application?._id}`}
                className="text-indigo-400 hover:text-indigo-300"
              >
                {incident.application?.name}
              </Link>
            </span>
          </div>
        </div>

        {/* Status Transition Buttons */}
        {allowedTransitions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {allowedTransitions.map((nextStatus) => (
              <Button
                key={nextStatus}
                variant={nextStatus === 'Resolved' ? 'success' : 'outline'}
                size="sm"
                loading={updatingStatus}
                onClick={() => handleStatusChange(nextStatus)}
              >
                Mark {nextStatus}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Linked Deployment Banner */}
      {incident.deployment && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <Link2 className="h-4 w-4" />
              Linked Deployment Record
            </div>
            <p className="text-sm text-zinc-200">
              <span className="font-mono font-medium">{incident.deployment.version}</span> in{' '}
              <strong>{incident.deployment.environment}</strong> (Commit{' '}
              <span className="font-mono">{incident.deployment.commitId}</span>)
            </p>
            {incident.deployment.failureReason && (
              <p className="text-xs text-rose-300">
                Failure reason: {incident.deployment.failureReason}
              </p>
            )}
          </div>
          <Link to={`/deployments/${incident.deployment._id}`}>
            <Button variant="outline" size="sm">
              Inspect Deployment
            </Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Description, Investigation Notes, Resolution */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Incident Summary" className="mb-3" />
            <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
              {incident.description}
            </p>
          </Card>

          <Card>
            <CardHeader
              title="Investigation Timeline"
              subtitle="Log root-cause findings and mitigation steps"
              className="mb-4"
            />
            {incident.investigationNotes?.length === 0 ? (
              <p className="text-xs text-zinc-500 mb-4">
                No investigation notes added yet. Adding a note automatically moves an Open incident
                to Investigating.
              </p>
            ) : (
              <div className="space-y-3 mb-5">
                {incident.investigationNotes.map((entry) => (
                  <div
                    key={entry._id}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-zinc-200">
                        {entry.addedBy?.name || 'Engineer'}
                      </span>
                      <span className="text-zinc-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(entry.addedAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-zinc-300">{entry.note}</p>
                  </div>
                ))}
              </div>
            )}

            {incident.status !== 'Closed' && (
              <form onSubmit={handleAddNote} className="space-y-3">
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add investigation findings or diagnostic command results..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="secondary" loading={savingNote}>
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Add Investigation Note
                  </Button>
                </div>
              </form>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Resolution Details"
              subtitle="Required before marking an incident as Resolved or Closed"
              className="mb-3"
            />
            {incident.status === 'Resolved' || incident.status === 'Closed' ? (
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Resolved {formatDateTime(incident.resolvedAt)}
                  {incident.resolvedBy ? ` by ${incident.resolvedBy.name}` : ''}
                </div>
                <p className="text-sm text-zinc-200">{incident.resolutionDetails}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <textarea
                  rows={3}
                  value={resolutionInput}
                  onChange={(e) => setResolutionInput(e.target.value)}
                  placeholder="Document how the issue was mitigated and verified..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex justify-end">
                  <Button
                    variant="success"
                    size="sm"
                    loading={updatingStatus}
                    onClick={() => handleStatusChange('Resolved')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Resolve Incident
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right: Ownership & Metadata */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <CardHeader title="Assignment & Ownership" />
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5" />
                  Assigned Developer
                </span>
              </label>
              <select
                value={assigneeId}
                onChange={(e) => handleAssign(e.target.value)}
                disabled={incident.status === 'Closed'}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 border-t border-zinc-800/80 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Reported By</span>
                <span className="font-medium text-zinc-200">{incident.reportedBy?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Created At</span>
                <span className="text-zinc-300">{formatDateTime(incident.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Last Updated</span>
                <span className="text-zinc-300">{formatDateTime(incident.updatedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Resolved At</span>
                <span className="text-zinc-300">{formatDateTime(incident.resolvedAt)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
