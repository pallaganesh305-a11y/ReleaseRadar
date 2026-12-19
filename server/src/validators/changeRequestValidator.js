const { z } = require('zod');
const { ENVIRONMENTS, CHANGE_REQUEST_STATUSES } = require('../utils/constants');
const {
  objectIdRegex,
  optionalObjectIdSchema,
  optionalEnumSchema,
  paginationQueryShape,
} = require('./commonValidator');

const createChangeRequestSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
  requestedChanges: z
    .string()
    .trim()
    .min(5, 'Requested changes description must be at least 5 characters')
    .max(2000),
  reason: z.string().trim().min(5, 'Reason must be at least 5 characters').max(1500),
  application: z.string().regex(objectIdRegex, 'Valid application ID is required'),
  targetEnvironment: z.enum(ENVIRONMENTS, {
    errorMap: () => ({ message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}` }),
  }),
});

const reviewChangeRequestSchema = z.object({
  decision: z.enum(['Approved', 'Rejected'], {
    errorMap: () => ({ message: 'Decision must be Approved or Rejected' }),
  }),
  comment: z.string().trim().max(1000).optional().default(''),
});

const listChangeRequestsQuerySchema = z.object({
  ...paginationQueryShape,
  status: optionalEnumSchema(CHANGE_REQUEST_STATUSES),
  application: optionalObjectIdSchema,
  targetEnvironment: optionalEnumSchema(ENVIRONMENTS),
});

module.exports = {
  createChangeRequestSchema,
  reviewChangeRequestSchema,
  listChangeRequestsQuerySchema,
};
