const Application = require('../models/Application');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const ChangeRequest = require('../models/ChangeRequest');
const Environment = require('../models/Environment');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildCaseInsensitiveRegex } = require('../utils/regex');
const { initializeEnvironmentsForApp } = require('./environmentService');
const { recordAuditLog } = require('./auditLogService');

async function createApplication(data, userId) {
  const ownerId = data.owner || userId;
  const ownerUser = await User.findById(ownerId);
  if (!ownerUser) {
    throw new AppError('Specified application owner does not exist.', 404);
  }

  const application = await Application.create({
    name: data.name,
    description: data.description,
    repositoryUrl: data.repositoryUrl,
    techStack: data.techStack,
    owner: ownerId,
    createdBy: userId,
  });

  await initializeEnvironmentsForApp(application._id);

  await recordAuditLog({
    userId,
    action: 'APPLICATION_CREATED',
    entityType: 'Application',
    entityId: application._id,
    description: `Registered application "${application.name}"`,
    metadata: { techStack: application.techStack },
  });

  return Application.findById(application._id)
    .populate('owner', 'name email role jobTitle')
    .populate('createdBy', 'name email');
}

async function listApplications(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.owner) {
    filter.owner = query.owner;
  }
  if (query.search) {
    const regex = buildCaseInsensitiveRegex(query.search);
    if (regex) {
      filter.$or = [{ name: regex }, { description: regex }, { techStack: regex }];
    }
  }

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('owner', 'name email role jobTitle')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  if (applications.length === 0) {
    return {
      items: [],
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  const appIds = applications.map((a) => a._id);
  const [deploymentCounts, openIncidentCounts] = await Promise.all([
    Deployment.aggregate([
      { $match: { application: { $in: appIds } } },
      { $group: { _id: '$application', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      {
        $match: {
          application: { $in: appIds },
          status: { $in: ['Open', 'Investigating'] },
        },
      },
      { $group: { _id: '$application', count: { $sum: 1 } } },
    ]),
  ]);

  const depMap = new Map(deploymentCounts.map((d) => [String(d._id), d.count]));
  const incMap = new Map(openIncidentCounts.map((i) => [String(i._id), i.count]));

  const enriched = applications.map((app) => ({
    ...app,
    deploymentCount: depMap.get(String(app._id)) || 0,
    openIncidentCount: incMap.get(String(app._id)) || 0,
  }));

  return {
    items: enriched,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function getApplicationById(id) {
  const application = await Application.findById(id)
    .populate('owner', 'name email role jobTitle')
    .populate('createdBy', 'name email')
    .lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const [environments, recentDeployments, openIncidents, deploymentCount, incidentCount] =
    await Promise.all([
      Environment.find({ application: id })
        .populate('lastDeployment', 'version commitId status createdAt')
        .sort({ name: 1 })
        .lean(),
      Deployment.find({ application: id })
        .populate('deployedBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Incident.find({ application: id })
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Deployment.countDocuments({ application: id }),
      Incident.countDocuments({ application: id }),
    ]);

  return {
    ...application,
    environments,
    recentDeployments,
    recentIncidents: openIncidents,
    stats: {
      deploymentCount,
      incidentCount,
    },
  };
}

async function updateApplication(id, updates, user) {
  const application = await Application.findById(id);
  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const isOwner = String(application.owner) === String(user._id);
  const isAdmin = user.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) {
    throw new AppError('Only an Admin or the application owner can update this application.', 403);
  }

  if (updates.owner) {
    const ownerUser = await User.findById(updates.owner);
    if (!ownerUser) {
      throw new AppError('Specified application owner does not exist.', 404);
    }
  }

  Object.assign(application, updates);
  await application.save();

  await recordAuditLog({
    userId: user._id,
    action: 'APPLICATION_UPDATED',
    entityType: 'Application',
    entityId: application._id,
    description: `Updated application "${application.name}"`,
    metadata: { updatedFields: Object.keys(updates) },
  });

  return Application.findById(application._id)
    .populate('owner', 'name email role jobTitle')
    .populate('createdBy', 'name email');
}

async function deleteApplication(id, userId) {
  const application = await Application.findById(id);
  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const [deploymentCount, incidentCount, changeRequestCount] = await Promise.all([
    Deployment.countDocuments({ application: id }),
    Incident.countDocuments({ application: id }),
    ChangeRequest.countDocuments({ application: id }),
  ]);

  if (deploymentCount > 0 || incidentCount > 0 || changeRequestCount > 0) {
    throw new AppError(
      `Cannot delete "${application.name}" because it has linked records (${deploymentCount} deployments, ${incidentCount} incidents, ${changeRequestCount} change requests). Archive or remove dependent records first.`,
      409
    );
  }

  await Environment.deleteMany({ application: id });
  await application.deleteOne();

  await recordAuditLog({
    userId,
    action: 'APPLICATION_DELETED',
    entityType: 'Application',
    entityId: id,
    description: `Deleted application "${application.name}"`,
  });

  return { deletedId: id };
}

module.exports = {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
