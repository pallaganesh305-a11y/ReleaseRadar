const Application = require('../models/Application');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { VALID_INCIDENT_TRANSITIONS } = require('../utils/constants');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildCaseInsensitiveRegex } = require('../utils/regex');
const { recordAuditLog } = require('./auditLogService');

async function createIncident(data, userId) {
  const application = await Application.findById(data.application);
  if (!application) {
    throw new AppError('Associated application not found.', 404);
  }

  let linkedDeployment = null;
  if (data.deployment) {
    linkedDeployment = await Deployment.findById(data.deployment);
    if (!linkedDeployment) {
      throw new AppError('Linked deployment record not found.', 404);
    }
    if (String(linkedDeployment.application) !== String(data.application)) {
      throw new AppError(
        'Linked deployment does not belong to the selected application.',
        400
      );
    }
  }

  if (data.assignedTo) {
    const assignee = await User.findById(data.assignedTo);
    if (!assignee) {
      throw new AppError('Assigned developer not found.', 404);
    }
  }

  const incident = await Incident.create({
    title: data.title,
    description: data.description,
    application: data.application,
    deployment: data.deployment || null,
    severity: data.severity,
    status: 'Open',
    reportedBy: userId,
    assignedTo: data.assignedTo || null,
  });

  await recordAuditLog({
    userId,
    action: 'INCIDENT_CREATED',
    entityType: 'Incident',
    entityId: incident._id,
    description: `Reported ${incident.severity} incident "${incident.title}" for "${application.name}"${linkedDeployment ? ` (linked to deployment ${linkedDeployment.version} in ${linkedDeployment.environment})` : ''}`,
    metadata: {
      severity: incident.severity,
      applicationId: application._id,
      deploymentId: linkedDeployment?._id || null,
      assignedTo: incident.assignedTo,
    },
  });

  return getIncidentById(incident._id);
}

async function listIncidents(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.severity) {
    filter.severity = query.severity;
  }
  if (query.application) {
    filter.application = query.application;
  }
  if (query.deployment) {
    filter.deployment = query.deployment;
  }
  if (query.assignedTo) {
    filter.assignedTo = query.assignedTo;
  }
  if (query.search) {
    const regex = buildCaseInsensitiveRegex(query.search);
    if (regex) {
      filter.$or = [{ title: regex }, { description: regex }];
    }
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('application', 'name')
      .populate('deployment', 'version environment status commitId')
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
  ]);

  return {
    items: incidents,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function getIncidentById(id) {
  const incident = await Incident.findById(id)
    .populate('application', 'name description repositoryUrl techStack')
    .populate('deployment', 'version environment status commitId failureReason createdAt')
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role jobTitle')
    .populate('resolvedBy', 'name email role')
    .populate('investigationNotes.addedBy', 'name email role')
    .lean();

  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  return incident;
}

async function updateIncident(id, updates, userId) {
  const incident = await Incident.findById(id).populate('application', 'name');
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  const previousStatus = incident.status;

  if (updates.status && updates.status !== previousStatus) {
    const allowed = VALID_INCIDENT_TRANSITIONS[previousStatus] || [];
    if (!allowed.includes(updates.status)) {
      const allowedText = allowed.length > 0 ? allowed.join(', ') : 'none (terminal state)';
      throw new AppError(
        `Invalid incident transition from '${previousStatus}' to '${updates.status}'. Allowed transitions: ${allowedText}.`,
        400
      );
    }
    incident.status = updates.status;
  }

  if (updates.assignedTo !== undefined) {
    if (updates.assignedTo) {
      const assignee = await User.findById(updates.assignedTo);
      if (!assignee) {
        throw new AppError('Assigned developer not found.', 404);
      }
    }
    incident.assignedTo = updates.assignedTo;
  }

  if (updates.title !== undefined) incident.title = updates.title;
  if (updates.description !== undefined) incident.description = updates.description;
  if (updates.severity !== undefined) incident.severity = updates.severity;
  if (updates.resolutionDetails !== undefined) {
    incident.resolutionDetails = updates.resolutionDetails;
  }

  if (updates.investigationNote) {
    incident.investigationNotes.push({
      note: updates.investigationNote,
      addedBy: userId,
      addedAt: new Date(),
    });
  }

  const isNewlyResolved =
    (incident.status === 'Resolved' || incident.status === 'Closed') &&
    previousStatus !== 'Resolved' &&
    previousStatus !== 'Closed';

  if (incident.status === 'Resolved' || incident.status === 'Closed') {
    if (!incident.resolutionDetails || !incident.resolutionDetails.trim()) {
      throw new AppError(
        'Resolution details are required when resolving or closing an incident.',
        400
      );
    }
    if (!incident.resolvedAt) {
      incident.resolvedAt = new Date();
      incident.resolvedBy = userId;
    }
  } else if (incident.status === 'Open' || incident.status === 'Investigating') {
    incident.resolvedAt = null;
    incident.resolvedBy = null;
  }

  await incident.save();

  await recordAuditLog({
    userId,
    action: isNewlyResolved ? 'INCIDENT_RESOLVED' : 'INCIDENT_UPDATED',
    entityType: 'Incident',
    entityId: incident._id,
    description: isNewlyResolved
      ? `Resolved incident "${incident.title}" (${incident.application.name}) — ${incident.resolutionDetails}`
      : `Updated incident "${incident.title}" (${previousStatus} -> ${incident.status})`,
    metadata: {
      previousStatus,
      newStatus: incident.status,
      severity: incident.severity,
    },
  });

  return getIncidentById(incident._id);
}

async function addInvestigationNote(id, { note }, userId) {
  const incident = await Incident.findById(id).populate('application', 'name');
  if (!incident) {
    throw new AppError('Incident not found.', 404);
  }

  incident.investigationNotes.push({
    note,
    addedBy: userId,
    addedAt: new Date(),
  });

  if (incident.status === 'Open') {
    incident.status = 'Investigating';
  }

  await incident.save();

  await recordAuditLog({
    userId,
    action: 'INCIDENT_UPDATED',
    entityType: 'Incident',
    entityId: incident._id,
    description: `Added investigation note to incident "${incident.title}"`,
  });

  return getIncidentById(incident._id);
}

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  addInvestigationNote,
};
