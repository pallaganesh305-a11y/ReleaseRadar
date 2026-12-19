import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  Rocket,
  AlertOctagon,
  GitPullRequest,
  Server,
  ScrollText,
  UserCircle,
  Radar,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/applications', label: 'Applications', icon: Boxes },
    ],
  },
  {
    label: 'Release Operations',
    items: [
      { to: '/deployments', label: 'Deployments', icon: Rocket },
      { to: '/incidents', label: 'Incidents', icon: AlertOctagon },
      { to: '/change-requests', label: 'Change Requests', icon: GitPullRequest },
      { to: '/environments', label: 'Environments', icon: Server },
    ],
  },
  {
    label: 'Governance',
    items: [
      { to: '/activity-logs', label: 'Activity & Audit', icon: ScrollText },
      { to: '/profile', label: 'Profile', icon: UserCircle },
    ],
  },
];

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-800/80 bg-[#0b0d12] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-zinc-800/80 px-4">
          <NavLink to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              <Radar className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                ReleaseRadar
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Control Plane
              </span>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                            : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100 border border-transparent'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {user && (
          <div className="border-t border-zinc-800/80 p-3">
            <div className="rounded-lg border border-zinc-800/80 bg-[#111318] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-zinc-200">{user.name}</p>
                <Badge label={user.role} />
              </div>
              <p className="mt-1 truncate text-[11px] text-zinc-500">{user.email}</p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
