const express = require('express');
const deploymentController = require('../controllers/deploymentController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { objectIdParamSchema } = require('../validators/commonValidator');
const {
  createDeploymentSchema,
  updateDeploymentStatusSchema,
  listDeploymentsQuerySchema,
} = require('../validators/deploymentValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(validate(listDeploymentsQuerySchema, 'query'), deploymentController.listDeployments)
  .post(validate(createDeploymentSchema), deploymentController.createDeployment);

router.get('/:id', validate(objectIdParamSchema, 'params'), deploymentController.getDeploymentById);
router.patch(
  '/:id/status',
  validate(objectIdParamSchema, 'params'),
  validate(updateDeploymentStatusSchema),
  deploymentController.updateDeploymentStatus
);

module.exports = router;
