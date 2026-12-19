const { z } = require('zod');
const { ENVIRONMENTS, ENVIRONMENT_STATUSES } = require('../utils/constants');
const {
  optionalObjectIdSchema,
  optionalEnumSchema,
  paginationQueryShape,
} = require('./commonValidator');

const updateEnvironmentSchema = z.object({
  notes: z.string().trim().max(500).optional().default(''),
});

const listEnvironmentsQuerySchema = z.object({
  ...paginationQueryShape,
  application: optionalObjectIdSchema,
  name: optionalEnumSchema(ENVIRONMENTS),
  deploymentStatus: optionalEnumSchema(ENVIRONMENT_STATUSES),
});

module.exports = {
  updateEnvironmentSchema,
  listEnvironmentsQuerySchema,
};
