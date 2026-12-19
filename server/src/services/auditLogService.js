const AuditLog = require('../models/AuditLog');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildCaseInsensitiveRegex } = require('../utils/regex');

async function recordAuditLog({
  userId,
  action,
  entityType,
  entityId,
  description,
  metadata = {},
}) {
  if (!userId || !entityId) {
    return null;
  }

  return AuditLog.create({
    user: userId,
    action,
    entityType,
    entityId,
    description,
    metadata,
    timestamp: new Date(),
  });
}

async function listAuditLogs(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.entityType) {
    filter.entityType = query.entityType;
  }
  if (typeof query.action === 'string' && query.action.trim()) {
    filter.action = query.action.trim().toUpperCase();
  }
  if (query.user) {
    filter.user = query.user;
  }
  if (query.search) {
    const regex = buildCaseInsensitiveRegex(query.search);
    if (regex) {
      filter.$or = [{ description: regex }, { action: regex }];
    }
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('user', 'name email role jobTitle')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items: logs,
    meta: buildPaginationMeta(total, page, limit),
  };
}

module.exports = {
  recordAuditLog,
  listAuditLogs,
};
