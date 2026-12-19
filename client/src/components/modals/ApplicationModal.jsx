import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { applicationService } from '../../services/applicationService';
import { extractErrorMessage } from '../../utils/formatters';

export function ApplicationModal({ isOpen, onClose, initialData = null, users = [], onSuccess }) {
  const toast = useToast();
  const isEditing = Boolean(initialData?._id);

  const [form, setForm] = useState({
    name: '',
    description: '',
    repositoryUrl: '',
    techStackInput: '',
    owner: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({
        name: initialData?.name || '',
        description: initialData?.description || '',
        repositoryUrl: initialData?.repositoryUrl || '',
        techStackInput: Array.isArray(initialData?.techStack)
          ? initialData.techStack.join(', ')
          : '',
        owner: initialData?.owner?._id || initialData?.owner || users[0]?._id || '',
      });
      setErrors({});
    }
  }, [isOpen, initialData, users]);

  const validateForm = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Application name must be at least 2 characters';
    if (form.description.trim().length < 5) next.description = 'Description must be at least 5 characters';
    if (!/^https?:\/\/.+/i.test(form.repositoryUrl.trim())) {
      next.repositoryUrl = 'Enter a valid http:// or https:// repository URL';
    }
    const stack = form.techStackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (stack.length === 0) next.techStackInput = 'Enter at least one technology (comma-separated)';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        repositoryUrl: form.repositoryUrl.trim(),
        techStack: form.techStackInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ...(form.owner ? { owner: form.owner } : {}),
      };

      const saved = isEditing
        ? await applicationService.update(initialData._id, payload)
        : await applicationService.create(payload);

      toast.success(isEditing ? 'Application updated.' : 'Application registered.');
      onSuccess?.(saved);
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
      title={isEditing ? 'Edit Application' : 'Register Application'}
      subtitle="Configure application metadata and assign an engineering owner."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Application Name *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g., BillingCore API"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">Description *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe what this service or application is responsible for..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.description && <p className="mt-1 text-xs text-rose-400">{errors.description}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Repository URL *
          </label>
          <input
            type="url"
            value={form.repositoryUrl}
            onChange={(e) => setForm((f) => ({ ...f, repositoryUrl: e.target.value }))}
            placeholder="https://github.com/org/service-repo"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none font-mono"
          />
          {errors.repositoryUrl && (
            <p className="mt-1 text-xs text-rose-400">{errors.repositoryUrl}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Technology Stack * <span className="text-zinc-500 font-normal">(comma-separated)</span>
          </label>
          <input
            type="text"
            value={form.techStackInput}
            onChange={(e) => setForm((f) => ({ ...f, techStackInput: e.target.value }))}
            placeholder="Node.js, Express, MongoDB, React"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
          {errors.techStackInput && (
            <p className="mt-1 text-xs text-rose-400">{errors.techStackInput}</p>
          )}
        </div>

        {users.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Application Owner
            </label>
            <select
              value={form.owner}
              onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Register Application'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
