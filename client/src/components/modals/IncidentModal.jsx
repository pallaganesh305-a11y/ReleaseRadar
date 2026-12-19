import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { incidentService } from '../../services/incidentService';
import { INCIDENT_SEVERITIES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export function IncidentModal({
  isOpen,
  onClose,
  applications = [],
  users = [],
  linkedDeployment = null,
  onSuccess,
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: '',
    description: '',
    application: '',
    deployment: '',
    severity: 'High',
    assignedTo: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (linkedDeployment) {
        const appId = linkedDeployment.application?._id || linkedDeployment.application || '';
        const appName = linkedDeployment.application?.name || 'Application';
        setForm({
          title: `${appName} ${linkedDeployment.version} deployment failure (${linkedDeployment.environment})`,
          description: linkedDeployment.failureReason
            ? `Triggered by failed deployment ${linkedDeployment.version} (commit ${linkedDeployment.commitId}). Failure reason: ${linkedDeployment.failureReason}`
            : `Triggered by failed deployment ${linkedDeployment.version} in ${linkedDeployment.environment}.`,
          application: appId,
          deployment: linkedDeployment._id,
          severity: linkedDeployment.environment === 'Production' ? 'Critical' : 'High',
          assignedTo: '',
        });
      } else {
        setForm({
          title: '',
          description: '',
          application: applications[0]?._id || '',
          deployment: '',
          severity: 'Medium',
          assignedTo: '',
        });
      }
      setErrors({});
    }
  }, [isOpen, linkedDeployment, applications]);

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Title must be at least 3 characters';
    if (form.description.trim().length < 5) next.description = 'Description must be at least 5 characters';
    if (!form.application) next.application = 'Select an application';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await incidentService.create({
        title: form.title.trim(),
        description: form.description.trim(),
        application: form.application,
        deployment: form.deployment || null,
        severity: form.severity,
        assignedTo: form.assignedTo || null,
      });
      toast.success('Incident reported and logged.');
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
      title={linkedDeployment ? 'Create Linked Incident' : 'Report Incident'}
      subtitle={
        linkedDeployment
          ? `Linked to failed deployment ${linkedDeployment.version} (${linkedDeployment.environment})`
          : 'Document a service disruption or release failure for investigation.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Incident Title *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g., Database migration lock timeout in Production"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Application *</label>
            <select
              value={form.application}
              disabled={Boolean(linkedDeployment)}
              onChange={(e) => setForm((f) => ({ ...f, application: e.target.value }))}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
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
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Severity *</label>
            <select
              value={form.severity}
              onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              {INCIDENT_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Assign To Developer
          </label>
          <select
            value={form.assignedTo}
            onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} — {u.jobTitle || u.role}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Description *</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe impact, symptoms, and affected components..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.description && <p className="mt-1 text-xs text-rose-400">{errors.description}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Create Incident
          </Button>
        </div>
      </form>
    </Modal>
  );
}
