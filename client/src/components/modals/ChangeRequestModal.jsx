import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { changeRequestService } from '../../services/changeRequestService';
import { ENVIRONMENTS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export function ChangeRequestModal({ isOpen, onClose, applications = [], onSuccess }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: '',
    application: '',
    targetEnvironment: 'Production',
    requestedChanges: '',
    reason: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({
        title: '',
        application: applications[0]?._id || '',
        targetEnvironment: 'Production',
        requestedChanges: '',
        reason: '',
      });
      setErrors({});
    }
  }, [isOpen, applications]);

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Title must be at least 3 characters';
    if (!form.application) next.application = 'Select an application';
    if (form.requestedChanges.trim().length < 5) {
      next.requestedChanges = 'Describe the requested changes';
    }
    if (form.reason.trim().length < 5) next.reason = 'Provide a justification or reason';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await changeRequestService.create({
        title: form.title.trim(),
        application: form.application,
        targetEnvironment: form.targetEnvironment,
        requestedChanges: form.requestedChanges.trim(),
        reason: form.reason.trim(),
      });
      toast.success('Change request submitted for approval.');
      onSuccess?.(created);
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
      title="Submit Change Request"
      subtitle="Request approval for configuration or release changes."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Title *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g., Increase DB connection pool size in Production"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Affected Application *
            </label>
            <select
              value={form.application}
              onChange={(e) => setForm((f) => ({ ...f, application: e.target.value }))}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Select application...</option>
              {applications.map((app) => (
                <option key={app._id} value={app._id}>
                  {app.name}
                </option>
              ))}
            </select>
            {errors.application && <p className="mt-1 text-xs text-rose-400">{errors.application}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Target Environment *
            </label>
            <select
              value={form.targetEnvironment}
              onChange={(e) => setForm((f) => ({ ...f, targetEnvironment: e.target.value }))}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Requested Changes *
          </label>
          <textarea
            rows={3}
            value={form.requestedChanges}
            onChange={(e) => setForm((f) => ({ ...f, requestedChanges: e.target.value }))}
            placeholder="Specify exact parameters, versions, or schema modifications..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.requestedChanges && (
            <p className="mt-1 text-xs text-rose-400">{errors.requestedChanges}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Reason / Justification *
          </label>
          <textarea
            rows={2}
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            placeholder="Explain why this change is needed and any rollback plan..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.reason && <p className="mt-1 text-xs text-rose-400">{errors.reason}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit for Approval
          </Button>
        </div>
      </form>
    </Modal>
  );
}
