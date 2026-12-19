const Application = require('../models/Application');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const ChangeRequest = require('../models/ChangeRequest');
const { DEPLOYMENT_STATUSES, ENVIRONMENTS } = require('../utils/constants');

async function getDashboardStats() {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalApplications,
    totalDeployments,
    successfulDeployments,
    failedDeployments,
    rolledBackDeployments,
    openIncidents,
    criticalOpenIncidents,
    pendingChangeRequests,
    statusCountsRaw,
    envCountsRaw,
    trendRaw,
    recentDeployments,
    recentIncidents,
  ] = await Promise.all([
    Application.countDocuments(),
    Deployment.countDocuments(),
    Deployment.countDocuments({ status: 'Successful' }),
    Deployment.countDocuments({ status: 'Failed' }),
    Deployment.countDocuments({ status: 'Rolled Back' }),
    Incident.countDocuments({ status: { $in: ['Open', 'Investigating'] } }),
    Incident.countDocuments({
      status: { $in: ['Open', 'Investigating'] },
      severity: 'Critical',
    }),
    ChangeRequest.countDocuments({ status: 'Pending' }),
    Deployment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Deployment.aggregate([{ $group: { _id: '$environment', count: { $sum: 1 } } }]),
    Deployment.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          total: { $sum: 1 },
          successful: {
            $sum: { $cond: [{ $eq: ['$status', 'Successful'] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'Failed'] }, 1, 0] },
          },
          other: {
            $sum: {
              $cond: [
                { $in: ['$status', ['Pending', 'In Progress', 'Rolled Back']] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Deployment.find()
      .populate('application', 'name')
      .populate('deployedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Incident.find()
      .populate('application', 'name')
      .populate('deployment', 'version environment')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const deploymentSuccessRate =
    totalDeployments > 0
      ? Number(((successfulDeployments / totalDeployments) * 100).toFixed(1))
      : 0;

  const statusMap = new Map(statusCountsRaw.map((item) => [item._id, item.count]));
  const deploymentStatusDistribution = DEPLOYMENT_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) || 0,
  }));

  const envMap = new Map(envCountsRaw.map((item) => [item._id, item.count]));
  const environmentBreakdown = ENVIRONMENTS.map((environment) => ({
    environment,
    count: envMap.get(environment) || 0,
  }));

  const trendMap = new Map(trendRaw.map((item) => [item._id, item]));
  const deploymentTrends = [];
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(fourteenDaysAgo);
    day.setDate(fourteenDaysAgo.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    const entry = trendMap.get(key);
    deploymentTrends.push({
      date: key,
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      total: entry ? entry.total : 0,
      successful: entry ? entry.successful : 0,
      failed: entry ? entry.failed : 0,
      other: entry ? entry.other : 0,
    });
  }

  return {
    metrics: {
      totalApplications,
      totalDeployments,
      successfulDeployments,
      failedDeployments,
      rolledBackDeployments,
      openIncidents,
      criticalOpenIncidents,
      pendingChangeRequests,
      deploymentSuccessRate,
    },
    deploymentStatusDistribution,
    environmentBreakdown,
    deploymentTrends,
    recentDeployments,
    recentIncidents,
  };
}

module.exports = {
  getDashboardStats,
};
