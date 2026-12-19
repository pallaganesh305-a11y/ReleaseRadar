const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const auditLogService = require('../services/auditLogService');

const listAuditLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await auditLogService.listAuditLogs(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Audit logs retrieved successfully.',
    data: { auditLogs: items },
    meta,
  });
});

module.exports = {
  listAuditLogs,
};
