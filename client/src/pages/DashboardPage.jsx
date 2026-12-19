import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Rocket,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  TrendingUp,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import { DeploymentTrendChart } from '../components/charts/DeploymentTrendChart';
import { StatusDistributionChart } from '../components/charts/StatusDistributionChart';
import { formatRelativeTime, extractErrorMessage } from '../utils/formatters';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const stats = await dashboardService.getStats();
      setData(stats);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) return <LoadingState message="Calculating live platform metrics..." />;
  if (error) return <ErrorState message={error} onRetry={fetchDashboard} />;

  const m = data.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">
            Platform Overview
          </h2>
          <p className="text-xs text-zinc-400">
            Real-time metrics computed directly from MongoDB deployment, incident, and change records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchDashboard}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Link to="/deployments">
            <Button size="sm">Manage Deployments</Button>
          </Link>
        </div>
      </div>

      {/* 6 Core Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard
          title="Total Applications"
          value={m.totalApplications}
          subtitle="Registered services"
          icon={Boxes}
          accent="indigo"
        />
        <StatCard
          title="Total Deployments"
          value={m.totalDeployments}
          subtitle="All environments"
          icon={Rocket}
          accent="sky"
        />
        <StatCard
          title="Successful"
          value={m.successfulDeployments}
          subtitle="Completed releases"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Failed"
          value={m.failedDeployments}
          subtitle="Require investigation"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Open Incidents"
          value={m.openIncidents}
          subtitle={`${m.criticalOpenIncidents} critical active`}
          icon={AlertOctagon}
          accent="amber"
        />
        <StatCard
          title="Success Rate"
          value={`${m.deploymentSuccessRate}%`}
          subtitle={`${m.pendingChangeRequests} pending CRs`}
          icon={TrendingUp}
          accent="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Deployment Activity Trends"
            subtitle="14-day simulated release volume by outcome"
            className="mb-4"
          />
          <DeploymentTrendChart data={data.deploymentTrends} />
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Deployment Status Distribution"
            subtitle="Breakdown across all lifecycle states"
            className="mb-4"
          />
          <StatusDistributionChart data={data.deploymentStatusDistribution} />
        </Card>
      </div>

      {/* Recent Deployments & Incidents */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding={false}>
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <CardHeader
              title="Recent Deployments"
              subtitle="Latest release records across environments"
              action={
                <Link
                  to="/deployments"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
          </div>
          {data.recentDeployments.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">No deployments recorded yet.</div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {data.recentDeployments.map((dep) => (
                <Link
                  key={dep._id}
                  to={`/deployments/${dep._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-zinc-200">
                        {dep.application?.name || 'Application'}
                      </span>
                      <span className="font-mono text-xs text-zinc-400">{dep.version}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {dep.deployedBy?.name || 'Engineer'} • {formatRelativeTime(dep.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge label={dep.environment} />
                    <Badge label={dep.status} showDot />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card padding={false}>
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <CardHeader
              title="Recent Incidents"
              subtitle="Active and recently resolved operational incidents"
              action={
                <Link
                  to="/incidents"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
          </div>
          {data.recentIncidents.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">No incidents reported yet.</div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {data.recentIncidents.map((inc) => (
                <Link
                  key={inc._id}
                  to={`/incidents/${inc._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-200">{inc.title}</p>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {inc.application?.name || 'Application'}
                      {inc.deployment ? ` • Linked to ${inc.deployment.version}` : ''} •{' '}
                      {formatRelativeTime(inc.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge label={inc.severity} />
                    <Badge label={inc.status} showDot />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
