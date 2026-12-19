import { Radar, ShieldCheck, Activity, GitBranch } from 'lucide-react';
import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 grid lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between border-r border-zinc-800/80 bg-[#0b0d12] p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
            <Radar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-zinc-100">ReleaseRadar</p>
            <p className="text-xs text-zinc-500">Deployment Intelligence &amp; Incident Management</p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-semibold tracking-tight text-zinc-100 leading-tight">
            Centralize releases, incidents, approvals, and audit trails.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Built for engineering teams that need deterministic release tracking, failure-to-incident
            traceability, and role-governed change approvals in one unified control plane.
          </p>

          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-3">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-indigo-400">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">Validated Release Lifecycles</p>
                <p className="text-xs text-zinc-400">
                  Enforce state transitions across Development, Staging, and Production records.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-rose-400">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">Failure-to-Incident Linkage</p>
                <p className="text-xs text-zinc-400">
                  Convert failed deployments directly into assigned, auditable incident investigations.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">Immutable Audit Trail</p>
                <p className="text-xs text-zinc-400">
                  Every login, deployment transition, approval, and resolution is recorded server-side.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          ReleaseRadar — Simulated Deployment &amp; Incident Management Platform
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              <Radar className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold text-zinc-100">ReleaseRadar</span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
