import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useToast } from '../../context/ToastContext';
import { deploymentService } from '../../services/deploymentService';
import { VALID_DEPLOYMENT_TRANSITIONS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export function DeploymentStatusModal({ isOpen, onClose, deployment, onSuccess }) {
  const toast = useToast();
  const allowedNext = deployment ? VALID_DEPLOYMENT_TRANSITIONS[deployment.status] || [] : [];

  const [status, setStatus] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && deployment) {
      const next = VALID_DEPLOYMENT_TRANSITIONS[deployment.status] || [];
      setStatus(next[0] || '');
      setFailureReason('');
      setNote('');
      setError('');
    }
  }, [isOpen, deployment]);

  if (!deployment) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!status) return;
    if (status === 'Failed' && !failureReason.trim()) {
      setError('A failure reason is required when marking a deployment as Failed.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await deploymentService.updateStatus(deployment._id, {
        status,
        failureReason: status === 'Failed' ? failureReason.trim() : undefined,
        note: note.trim() || undefined,
      });
      toast.success(`Deployment transitioned to ${updated.status}.`);
      onSuccess?.(updated);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Deployment Status"
      subtitle={`${deployment.application?.name || 'Application'} • ${deployment.version} (${deployment.environment})`}
    >
      <div className="mb-4 flex items-center gap-2 text-xs text-zinc-400">
        <span>Current status:</span>
        <Badge label={deployment.status} showDot />
      </div>

      {allowedNext.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-300">
          This deployment is in a terminal state (<strong>{deployment.status}</strong>) and cannot
          transition further.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Target Status *</label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              {allowedNext.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {status === 'Failed' && (
            <div>
              <label className="block text-xs font-medium text-rose-300 mb-1.5">
                Failure Reason *
              </label>
              <textarea
                rows={3}
                value={failureReason}
                onChange={(e) => setFailureReason(e.target.value)}
                placeholder="Document the root cause or pipeline error..."
                className="w-full rounded-lg border border-rose-500/40 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Transition Note <span className="text-zinc-500 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Healthchecks verified in staging"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={status === 'Failed' ? 'danger' : 'primary'}
              loading={submitting}
            >
              Transition to {status}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
