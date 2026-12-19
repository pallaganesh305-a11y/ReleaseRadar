import { Menu, LogOut, UserCircle } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';

const ROUTE_TITLES = [
  { path: '/dashboard', title: 'Operations Dashboard' },
  { path: '/applications', title: 'Applications' },
  { path: '/deployments', title: 'Deployments' },
  { path: '/incidents', title: 'Incidents' },
  { path: '/change-requests', title: 'Change Requests' },
  { path: '/environments', title: 'Environments' },
  { path: '/activity-logs', title: 'Activity & Audit Logs' },
  { path: '/profile', title: 'User Profile' },
];

export function Topbar({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const currentMatch = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.path));
  const title = currentMatch ? currentMatch.title : 'ReleaseRadar';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800/80 bg-[#09090b]/90 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2.5">
          <h1 className="text-sm font-semibold text-zinc-100 sm:text-base">{title}</h1>
          <span className="hidden sm:inline-flex items-center rounded-md border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 text-[11px] text-zinc-400">
            Simulated Release Ledger
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {user && (
          <>
            <Link
              to="/profile"
              className="hidden sm:flex items-center gap-2 rounded-lg border border-zinc-800/80 bg-[#111318] px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-700 transition-colors"
            >
              <UserCircle className="h-3.5 w-3.5 text-zinc-400" />
              <span className="font-medium">{user.name}</span>
              <Badge label={user.role} />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
