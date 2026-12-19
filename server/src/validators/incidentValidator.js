const { z } = require('zod');
const { INCIDENT_SEVERITIES, INCIDENT_STATUSES } = require('../utils/constants');
const {
  objectIdRegex,
  optionalObjectIdSchema,
  optionalEnumSchema,
  paginationQueryShape,
} = require('./commonValidator');

const createIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Incident title must be at least 3 characters').max(150),
  description: z.string().trim().min(5, 'Incident description must be at least 5 characters').max(2000),
  application: z.string().regex(objectIdRegex, 'Valid application ID is required'),
  deployment: z
    .string()
    .regex(objectIdRegex, 'Invalid deployment ID')
    .nullable()
    .optional(),
  severity: z.enum(INCIDENT_SEVERITIES, {
    errorMap: () => ({ message: `Severity must be one of: ${INCIDENT_SEVERITIES.join(', ')}` }),
  }),
  assignedTo: z
    .string()
    .regex(objectIdRegex, 'Invalid assignee user ID')
    .nullable()
    .optional(),
});

const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(5).max(2000).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    assignedTo: z.string().regex(objectIdRegex, 'Invalid assignee user ID').nullable().optional(),
    resolutionDetails: z.string().trim().max(2000).optional(),
    investigationNote: z.string().trim().min(1).max(1500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const addInvestigationNoteSchema = z.object({
  note: z.string().trim().min(2, 'Investigation note must be at least 2 characters').max(1500),
});

const listIncidentsQuerySchema = z.object({
  ...paginationQueryShape,
  status: optionalEnumSchema(INCIDENT_STATUSES),
  severity: optionalEnumSchema(INCIDENT_SEVERITIES),
  application: optionalObjectIdSchema,
  deployment: optionalObjectIdSchema,
  assignedTo: optionalObjectIdSchema,
});

module.exports = {
  createIncidentSchema,
  updateIncidentSchema,
  addInvestigationNoteSchema,
  listIncidentsQuerySchema,
};
