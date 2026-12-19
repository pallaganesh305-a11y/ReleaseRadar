import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ExternalLink, Pencil, Trash2, Boxes } from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ApplicationModal } from '../components/modals/ApplicationModal';
import { extractErrorMessage, formatShortDate } from '../utils/formatters';

export function ApplicationsPage() {
  const { isAdmin, user } = useAuth();
  const toast = useToast();

  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await applicationService.list({
        page,
        limit: 9,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      setApplications(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    authService
      .listUsers()
      .then(setUsers)
      .catch(() => {});
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await applicationService.remove(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchApplications();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Application Registry</h2>
          <p className="text-xs text-zinc-400">
            Manage registered software services, tech stacks, owners, and release targets.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingApp(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Register Application
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by application name, description, or tech stack..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Loading applications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchApplications} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No applications found"
          description={
            search
              ? 'No applications match your current search filter.'
              : 'Register your first application to start tracking deployments and incidents.'
          }
          action={
            !search && (
              <Button
                onClick={() => {
                  setEditingApp(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Register Application
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {applications.map((app) => {
              const canEdit = isAdmin || app.owner?._id === user?._id;
              return (
                <Card key={app._id} className="flex flex-col justify-between hover:border-zinc-700/80 transition-colors">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/applications/${app._id}`}
                        className="text-base font-semibold text-zinc-100 hover:text-indigo-300 transition-colors"
                      >
                        {app.name}
                      </Link>
                      <a
                        href={app.repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-zinc-500 hover:text-zinc-200 transition-colors"
                        title="Open repository"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs text-zinc-400 leading-relaxed">
                      {app.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {app.techStack.map((tech) => (
                        <Badge key={tech} label={tech} variant="neutral" />
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-zinc-800/80 pt-3">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Owner: {app.owner?.name || 'Unassigned'}</span>
                      <span>{formatShortDate(app.createdAt)}</span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-zinc-400">
                          <strong className="text-zinc-200">{app.deploymentCount || 0}</strong>{' '}
                          deployments
                        </span>
                        <span className="text-zinc-400">
                          <strong
                            className={
                              app.openIncidentCount > 0 ? 'text-rose-400' : 'text-zinc-200'
                            }
                          >
                            {app.openIncidentCount || 0}
                          </strong>{' '}
                          open incidents
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingApp(app);
                              setModalOpen(true);
                            }}
                            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                            title="Edit application"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
                            title="Delete application"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <Card padding={false}>
            <Pagination meta={meta} onPageChange={setPage} />
          </Card>
        </>
      )}

      <ApplicationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingApp}
        users={users}
        onSuccess={fetchApplications}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Application"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Deletion is blocked automatically if linked deployments, incidents, or change requests exist.`}
        confirmLabel="Delete Application"
      />
    </div>
  );
}
