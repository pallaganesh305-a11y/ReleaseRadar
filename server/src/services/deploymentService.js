const Application = require('../models/Application');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const { VALID_DEPLOYMENT_TRANSITIONS } = require('../utils/constants');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildCaseInsensitiveRegex } = require('../utils/regex');
const { syncEnvironmentFromDeployment } = require('./environmentService');
const { recordAuditLog } = require('./auditLogService');

async function createDeployment(data, userId) {
  const application = await Application.findById(data.application);
  if (!application) {
    throw new AppError('Target application not found.', 404);
  }

  const initialStatus = data.status || 'Pending';
  const now = new Date();

  const deployment = await Deployment.create({
    application: data.application,
    environment: data.environment,
    version: data.version,
    commitId: data.commitId,
    description: data.description,
    status: initialStatus,
    failureReason: initialStatus === 'Failed' ? data.failureReason : '',
    deployedBy: userId,
    startedAt: initialStatus === 'In Progress' || initialStatus === 'Successful' || initialStatus === 'Failed' ? now : null,
    completedAt: initialStatus === 'Successful' || initialStatus === 'Failed' || initialStatus === 'Rolled Back' ? now : null,
    statusHistory: [
      {
        status: initialStatus,
        changedBy: userId,
        note:
          initialStatus === 'Failed'
            ? `Initial failure: ${data.failureReason}`
            : `Deployment created in ${initialStatus} state`,
        changedAt: now,
      },
    ],
  });

  await syncEnvironmentFromDeployment(deployment);

  await recordAuditLog({
    userId,
    action: 'DEPLOYMENT_CREATED',
    entityType: 'Deployment',
    entityId: deployment._id,
    description: `Created deployment ${deployment.version} for "${application.name}" (${deployment.environment}) with status ${deployment.status}`,
    metadata: {
      applicationId: application._id,
      environment: deployment.environment,
      version: deployment.version,
      commitId: deployment.commitId,
      status: deployment.status,
    },
  });

  return Deployment.findById(deployment._id)
    .populate('application', 'name techStack')
    .populate('deployedBy', 'name email role')
    .populate('statusHistory.changedBy', 'name email');
}

async function listDeployments(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.application) {
    filter.application = query.application;
  }
  if (query.environment) {
    filter.environment = query.environment;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const regex = buildCaseInsensitiveRegex(query.search);
    if (regex) {
      filter.$or = [{ version: regex }, { commitId: regex }, { description: regex }];
    }
  }

  const [deployments, total] = await Promise.all([
    Deployment.find(filter)
      .populate('application', 'name techStack')
      .populate('deployedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Deployment.countDocuments(filter),
  ]);

  return {
    items: deployments,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function getDeploymentById(id) {
  const deployment = await Deployment.findById(id)
    .populate('application', 'name description repositoryUrl techStack owner')
    .populate('deployedBy', 'name email role jobTitle')
    .populate('statusHistory.changedBy', 'name email role')
    .lean();

  if (!deployment) {
    throw new AppError('Deployment record not found.', 404);
  }

  const linkedIncidents = await Incident.find({ deployment: id })
    .populate('reportedBy', 'name email')
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  return {
    ...deployment,
    linkedIncidents,
  };
}

async function updateDeploymentStatus(id, { status, failureReason, note }, userId) {
  const deployment = await Deployment.findById(id).populate('application', 'name');
  if (!deployment) {
    throw new AppError('Deployment record not found.', 404);
  }

  const currentStatus = deployment.status;
  if (currentStatus === status) {
    throw new AppError(`Deployment is already in '${status}' status.`, 400);
  }

  const allowedNext = VALID_DEPLOYMENT_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(status)) {
    const allowedText =
      allowedNext.length > 0 ? allowedNext.join(', ') : 'none (terminal state)';
    throw new AppError(
      `Invalid status transition from '${currentStatus}' to '${status}'. Allowed transitions: ${allowedText}.`,
      400
    );
  }

  if (status === 'Failed' && (!failureReason || !failureReason.trim())) {
    throw new AppError('A failure reason is required when marking a deployment as Failed.', 400);
  }

  const now = new Date();
  deployment.status = status;

  if (status === 'In Progress' && !deployment.startedAt) {
    deployment.startedAt = now;
  }

  if (['Successful', 'Failed', 'Rolled Back'].includes(status)) {
    if (!deployment.startedAt) {
      deployment.startedAt = now;
    }
    deployment.completedAt = now;
  }

  if (status === 'Failed') {
    deployment.failureReason = failureReason.trim();
  }

  deployment.statusHistory.push({
    status,
    changedBy: userId,
    note:
      status === 'Failed'
        ? failureReason.trim()
        : note?.trim() || `Transitioned from ${currentStatus} to ${status}`,
    changedAt: now,
  });

  await deployment.save();
  await syncEnvironmentFromDeployment({
    ...deployment.toObject(),
    application: deployment.application._id,
  });

  await recordAuditLog({
    userId,
    action: 'DEPLOYMENT_STATUS_UPDATED',
    entityType: 'Deployment',
    entityId: deployment._id,
    description: `Deployment ${deployment.version} for "${deployment.application.name}" (${deployment.environment}) changed from ${currentStatus} to ${status}${status === 'Failed' ? ` — Reason: ${deployment.failureReason}` : ''}`,
    metadata: {
      previousStatus: currentStatus,
      newStatus: status,
      environment: deployment.environment,
      failureReason: deployment.failureReason || undefined,
    },
  });

  return getDeploymentById(deployment._id);
}

module.exports = {
  createDeployment,
  listDeployments,
  getDeploymentById,
  updateDeploymentStatus,
};
