const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const { ENVIRONMENTS } = require('../utils/constants');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function initializeEnvironmentsForApp(applicationId) {
  const ops = ENVIRONMENTS.map((envName) => ({
    updateOne: {
      filter: { application: applicationId, name: envName },
      update: {
        $setOnInsert: {
          application: applicationId,
          name: envName,
          currentVersion: 'Not Deployed',
          deploymentStatus: 'Not Deployed',
          lastDeployment: null,
          lastDeployedAt: null,
        },
      },
      upsert: true,
    },
  }));

  await Environment.bulkWrite(ops);
}

async function syncEnvironmentFromDeployment(deployment) {
  try {
    const existing = await Environment.findOne({
      application: deployment.application,
      name: deployment.environment,
    }).populate('lastDeployment', 'createdAt');

    if (existing && existing.lastDeployment) {
      const isSameDeployment = String(existing.lastDeployment._id) === String(deployment._id);
      if (!isSameDeployment) {
        const existingCreatedAt = new Date(existing.lastDeployment.createdAt).getTime();
        const incomingCreatedAt = new Date(deployment.createdAt || Date.now()).getTime();
        const isOlderByTimestamp = incomingCreatedAt < existingCreatedAt;
        const isOlderAtSameTimestamp =
          incomingCreatedAt === existingCreatedAt &&
          String(deployment._id) < String(existing.lastDeployment._id);

        if (isOlderByTimestamp || isOlderAtSameTimestamp) {
          return existing;
        }
      }
    }

    let lastError = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const synchronized = await Environment.findOneAndUpdate(
          { application: deployment.application, name: deployment.environment },
          {
            $set: {
              currentVersion: deployment.version,
              lastDeployment: deployment._id,
              lastDeployedAt: deployment.completedAt || deployment.updatedAt || new Date(),
              deploymentStatus: deployment.status,
            },
          },
          { new: true, upsert: true, runValidators: true }
        );

        if (
          synchronized &&
          synchronized.currentVersion === deployment.version &&
          synchronized.deploymentStatus === deployment.status &&
          String(synchronized.lastDeployment) === String(deployment._id)
        ) {
          return synchronized;
        }

        lastError = new Error('Environment synchronization did not persist the reconciled state.');
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError || new Error('Environment synchronization failed.');
  } catch (error) {
    throw new AppError(
      'Environment synchronization failed. The deployment was recorded, but environment state could not be reconciled.',
      500
    );
  }
}

async function listEnvironments(query) {
  const { page, limit, skip } = parsePagination({ ...query, limit: query.limit || 30 });
  const filter = {};

  if (query.application) {
    filter.application = query.application;
  }
  if (query.name) {
    filter.name = query.name;
  }
  if (query.deploymentStatus) {
    filter.deploymentStatus = query.deploymentStatus;
  }

  const [environments, total] = await Promise.all([
    Environment.find(filter)
      .populate('application', 'name techStack owner')
      .populate({
        path: 'lastDeployment',
        select: 'version commitId status deployedBy createdAt completedAt',
        populate: { path: 'deployedBy', select: 'name email' },
      })
      .sort({ name: 1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Environment.countDocuments(filter),
  ]);

  return {
    items: environments,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function updateEnvironmentNotes(id, { notes }) {
  const environment = await Environment.findByIdAndUpdate(
    id,
    { $set: { notes } },
    { new: true, runValidators: true }
  )
    .populate('application', 'name techStack')
    .populate('lastDeployment', 'version commitId status');

  if (!environment) {
    throw new AppError('Environment record not found.', 404);
  }

  return environment;
}

module.exports = {
  initializeEnvironmentsForApp,
  syncEnvironmentFromDeployment,
  listEnvironments,
  updateEnvironmentNotes,
};
