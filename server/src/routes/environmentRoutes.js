const express = require('express');
const environmentController = require('../controllers/environmentController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { objectIdParamSchema } = require('../validators/commonValidator');
const {
  updateEnvironmentSchema,
  listEnvironmentsQuerySchema,
} = require('../validators/environmentValidator');

const router = express.Router();

router.use(protect);

router.get('/', validate(listEnvironmentsQuerySchema, 'query'), environmentController.listEnvironments);
router.patch(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  validate(updateEnvironmentSchema),
  environmentController.updateEnvironmentNotes
);

module.exports = router;
