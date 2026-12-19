import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="rounded-xl border border-zinc-800 bg-[#111318] p-4 text-indigo-400">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-zinc-100">404 — Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-zinc-400">
        The route you requested does not exist in ReleaseRadar.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button>Return to Dashboard</Button>
      </Link>
    </div>
  );
}
