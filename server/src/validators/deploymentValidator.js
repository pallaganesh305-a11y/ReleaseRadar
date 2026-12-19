const { z } = require('zod');
const { ENVIRONMENTS, DEPLOYMENT_STATUSES } = require('../utils/constants');
const {
  objectIdRegex,
  optionalObjectIdSchema,
  optionalEnumSchema,
  paginationQueryShape,
} = require('./commonValidator');

const createDeploymentSchema = z
  .object({
    application: z.string().regex(objectIdRegex, 'Valid application ID is required'),
    environment: z.enum(ENVIRONMENTS, {
      errorMap: () => ({ message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}` }),
    }),
    version: z.string().trim().min(1, 'Version number is required').max(40),
    commitId: z
      .string()
      .trim()
      .min(6, 'Commit ID must be at least 6 characters')
      .max(64, 'Commit ID cannot exceed 64 characters'),
    description: z.string().trim().min(3, 'Deployment description is required').max(1000),
    status: z.enum(DEPLOYMENT_STATUSES).optional().default('Pending'),
    failureReason: z.string().trim().max(1000).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'Failed' && (!data.failureReason || !data.failureReason.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['failureReason'],
        message: 'A failure reason is required when deployment status is Failed',
      });
    }
  });

const updateDeploymentStatusSchema = z
  .object({
    status: z.enum(DEPLOYMENT_STATUSES, {
      errorMap: () => ({ message: `Status must be one of: ${DEPLOYMENT_STATUSES.join(', ')}` }),
    }),
    failureReason: z.string().trim().max(1000).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'Failed' && (!data.failureReason || !data.failureReason.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['failureReason'],
        message: 'A failure reason is required when marking a deployment as Failed',
      });
    }
  });

const listDeploymentsQuerySchema = z.object({
  ...paginationQueryShape,
  application: optionalObjectIdSchema,
  environment: optionalEnumSchema(ENVIRONMENTS),
  status: optionalEnumSchema(DEPLOYMENT_STATUSES),
});

module.exports = {
  createDeploymentSchema,
  updateDeploymentStatusSchema,
  listDeploymentsQuerySchema,
};
