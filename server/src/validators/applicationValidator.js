const { z } = require('zod');
const {
  objectIdRegex,
  optionalObjectIdSchema,
  paginationQueryShape,
} = require('./commonValidator');

const createApplicationSchema = z.object({
  name: z.string().trim().min(2, 'Application name must be at least 2 characters').max(100),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(1000),
  repositoryUrl: z
    .string()
    .trim()
    .url('Repository URL must be a valid URL')
    .refine((val) => /^https?:\/\//i.test(val), 'Repository URL must start with http:// or https://'),
  techStack: z
    .array(z.string().trim().min(1))
    .min(1, 'Select or enter at least one technology'),
  owner: z.string().regex(objectIdRegex, 'Invalid owner user ID').optional(),
});

const updateApplicationSchema = createApplicationSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

const listApplicationsQuerySchema = z.object({
  ...paginationQueryShape,
  owner: optionalObjectIdSchema,
});

module.exports = {
  createApplicationSchema,
  updateApplicationSchema,
  listApplicationsQuerySchema,
};
