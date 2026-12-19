import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { deploymentService } from '../../services/deploymentService';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export function DeploymentModal({
  isOpen,
  onClose,
  applications = [],
  defaultApplicationId = '',
  onSuccess,
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    application: '',
    environment: 'Staging',
    version: '',
    commitId: '',
    description: '',
    status: 'Pending',
    failureReason: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({
        application: defaultApplicationId || applications[0]?._id || '',
        environment: 'Staging',
        version: '',
        commitId: '',
        description: '',
        status: 'Pending',
        failureReason: '',
      });
      setErrors({});
    }
  }, [isOpen, applications, defaultApplicationId]);

  const validate = () => {
    const next = {};
    if (!form.application) next.application = 'Select an application';
    if (!form.version.trim()) next.version = 'Version number is required';
    if (form.commitId.trim().length < 6) next.commitId = 'Commit ID must be at least 6 characters';
    if (form.description.trim().length < 3) next.description = 'Description is required';
    if (form.status === 'Failed' && !form.failureReason.trim()) {
      next.failureReason = 'Failure reason is required when creating a Failed deployment';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await deploymentService.create({
        application: form.application,
        environment: form.environment,
        version: form.version.trim(),
        commitId: form.commitId.trim(),
        description: form.description.trim(),
        status: form.status,
        failureReason: form.status === 'Failed' ? form.failureReason.trim() : '',
      });
      toast.success(`Deployment ${created.version} created in ${created.status} state.`);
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
      title="Create Deployment Record"
      subtitle="Log a simulated deployment and track its lifecycle across environments."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Application *</label>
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
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Environment *</label>
            <select
              value={form.environment}
              onChange={(e) => setForm((f) => ({ ...f, environment: e.target.value }))}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Version *</label>
            <input
              type="text"
              value={form.version}
              onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
              placeholder="e.g., v2.5.0"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 font-mono focus:border-indigo-500 focus:outline-none"
            />
            {errors.version && <p className="mt-1 text-xs text-rose-400">{errors.version}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Commit ID *</label>
            <input
              type="text"
              value={form.commitId}
              onChange={(e) => setForm((f) => ({ ...f, commitId: e.target.value }))}
              placeholder="e.g., a1b2c3d4"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 font-mono focus:border-indigo-500 focus:outline-none"
            />
            {errors.commitId && <p className="mt-1 text-xs text-rose-400">{errors.commitId}</p>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Initial Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            {DEPLOYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Deployment Description *
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Summarize changes included in this release..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.description && <p className="mt-1 text-xs text-rose-400">{errors.description}</p>}
        </div>

        {form.status === 'Failed' && (
          <div>
            <label className="block text-xs font-medium text-rose-300 mb-1.5">
              Failure Reason *
            </label>
            <textarea
              rows={2}
              value={form.failureReason}
              onChange={(e) => setForm((f) => ({ ...f, failureReason: e.target.value }))}
              placeholder="Explain why this deployment failed..."
              className="w-full rounded-lg border border-rose-500/40 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
            {errors.failureReason && (
              <p className="mt-1 text-xs text-rose-400">{errors.failureReason}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create Deployment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
