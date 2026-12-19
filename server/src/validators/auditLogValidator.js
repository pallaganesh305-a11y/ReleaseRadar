const { z } = require('zod');
const { AUDIT_ENTITY_TYPES } = require('../utils/constants');
const {
  emptyToUndefined,
  optionalObjectIdSchema,
  optionalEnumSchema,
  paginationQueryShape,
} = require('./commonValidator');

const listAuditLogsQuerySchema = z.object({
  ...paginationQueryShape,
  entityType: optionalEnumSchema(AUDIT_ENTITY_TYPES),
  action: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(80).optional()
  ),
  user: optionalObjectIdSchema,
});

module.exports = {
  listAuditLogsQuerySchema,
};
