const { z } = require('zod');

const objectIdRegex = /^[a-f\d]{24}$/i;

const emptyToUndefined = (val) => (val === '' ? undefined : val);

const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid resource ID format');

const optionalObjectIdSchema = z.preprocess(emptyToUndefined, objectIdSchema.optional());

const optionalEnumSchema = (values) =>
  z.preprocess(
    emptyToUndefined,
    z
      .enum(values, {
        errorMap: () => ({ message: `Value must be one of: ${values.join(', ')}` }),
      })
      .optional()
  );

const objectIdParamSchema = z.object({
  id: objectIdSchema,
});

const paginationQueryShape = {
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).optional()),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).optional()),
  search: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
};

module.exports = {
  objectIdRegex,
  emptyToUndefined,
  objectIdSchema,
  optionalObjectIdSchema,
  optionalEnumSchema,
  objectIdParamSchema,
  paginationQueryShape,
};
