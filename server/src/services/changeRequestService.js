const Application = require('../models/Application');
const ChangeRequest = require('../models/ChangeRequest');
const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildCaseInsensitiveRegex } = require('../utils/regex');
const { recordAuditLog } = require('./auditLogService');

async function createChangeRequest(data, userId) {
  const application = await Application.findById(data.application);
  if (!application) {
    throw new AppError('Affected application not found.', 404);
  }

  const environment = await Environment.findOne({
    application: data.application,
    name: data.targetEnvironment,
  });
  if (!environment) {
    throw new AppError(
      `Target environment "${data.targetEnvironment}" is not configured for this application.`,
      400
    );
  }

  const changeRequest = await ChangeRequest.create({
    title: data.title,
    requestedChanges: data.requestedChanges,
    reason: data.reason,
    application: data.application,
    targetEnvironment: data.targetEnvironment,
    status: 'Pending',
    requestedBy: userId,
  });

  await recordAuditLog({
    userId,
    action: 'CHANGE_REQUEST_CREATED',
    entityType: 'ChangeRequest',
    entityId: changeRequest._id,
    description: `Submitted change request "${changeRequest.title}" for "${application.name}" (${changeRequest.targetEnvironment})`,
    metadata: {
      applicationId: application._id,
      targetEnvironment: changeRequest.targetEnvironment,
    },
  });

  return getChangeRequestById(changeRequest._id);
}

async function listChangeRequests(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.application) {
    filter.application = query.application;
  }
  if (query.targetEnvironment) {
    filter.targetEnvironment = query.targetEnvironment;
  }
  if (query.search) {
    const regex = buildCaseInsensitiveRegex(query.search);
    if (regex) {
      filter.$or = [{ title: regex }, { requestedChanges: regex }, { reason: regex }];
    }
  }

  const [items, total] = await Promise.all([
    ChangeRequest.find(filter)
      .populate('application', 'name')
      .populate('requestedBy', 'name email role')
      .populate('approvalDetails.approver', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChangeRequest.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function getChangeRequestById(id) {
  const cr = await ChangeRequest.findById(id)
    .populate('application', 'name description techStack')
    .populate('requestedBy', 'name email role jobTitle')
    .populate('approvalDetails.approver', 'name email role')
    .lean();

  if (!cr) {
    throw new AppError('Change request not found.', 404);
  }

  return cr;
}

async function reviewChangeRequest(id, { decision, comment }, approverId) {
  const cr = await ChangeRequest.findById(id).populate('application', 'name');
  if (!cr) {
    throw new AppError('Change request not found.', 404);
  }

  if (cr.status !== 'Pending') {
    throw new AppError(
      `Change request has already been ${cr.status.toLowerCase()} and cannot be reviewed again.`,
      400
    );
  }

  cr.status = decision;
  cr.approvalDetails = {
    approver: approverId,
    decision,
    comment: comment || '',
    decidedAt: new Date(),
  };

  await cr.save();

  await recordAuditLog({
    userId: approverId,
    action: decision === 'Approved' ? 'CHANGE_REQUEST_APPROVED' : 'CHANGE_REQUEST_REJECTED',
    entityType: 'ChangeRequest',
    entityId: cr._id,
    description: `${decision} change request "${cr.title}" for "${cr.application.name}" (${cr.targetEnvironment})`,
    metadata: {
      decision,
      comment: comment || '',
      targetEnvironment: cr.targetEnvironment,
    },
  });

  return getChangeRequestById(cr._id);
}

module.exports = {
  createChangeRequest,
  listChangeRequests,
  getChangeRequestById,
  reviewChangeRequest,
};
