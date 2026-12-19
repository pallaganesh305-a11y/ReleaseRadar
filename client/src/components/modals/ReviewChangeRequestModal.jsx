import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useToast } from '../../context/ToastContext';
import { changeRequestService } from '../../services/changeRequestService';
import { extractErrorMessage } from '../../utils/formatters';

export function ReviewChangeRequestModal({ isOpen, onClose, changeRequest, onSuccess }) {
  const toast = useToast();
  const [decision, setDecision] = useState('Approved');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDecision('Approved');
      setComment('');
    }
  }, [isOpen]);

  if (!changeRequest) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await changeRequestService.review(changeRequest._id, {
        decision,
        comment: comment.trim(),
      });
      toast.success(`Change request ${decision.toLowerCase()}.`);
      onSuccess?.(updated);
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Review Change Request"
      subtitle={`${changeRequest.application?.name || 'Application'} • ${changeRequest.targetEnvironment}`}
    >
      <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 mb-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium text-zinc-100">{changeRequest.title}</h4>
          <Badge label={changeRequest.targetEnvironment} />
        </div>
        <p className="text-xs text-zinc-400">{changeRequest.requestedChanges}</p>
        <p className="text-xs text-zinc-500">
          <strong className="text-zinc-300">Reason:</strong> {changeRequest.reason}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Decision *</label>
          <div className="grid grid-cols-2 gap-3">
            {['Approved', 'Rejected'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setDecision(option)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  decision === option
                    ? option === 'Approved'
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/50 bg-rose-500/10 text-rose-300'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Review Comment</label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Record approval notes or conditions..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={decision === 'Approved' ? 'success' : 'danger'}
            loading={submitting}
          >
            Confirm {decision}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
