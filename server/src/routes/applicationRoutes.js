const express = require('express');
const applicationController = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');
const { objectIdParamSchema } = require('../validators/commonValidator');
const {
  createApplicationSchema,
  updateApplicationSchema,
  listApplicationsQuerySchema,
} = require('../validators/applicationValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(validate(listApplicationsQuerySchema, 'query'), applicationController.listApplications)
  .post(validate(createApplicationSchema), applicationController.createApplication);

router
  .route('/:id')
  .all(validate(objectIdParamSchema, 'params'))
  .get(applicationController.getApplicationById)
  .patch(validate(updateApplicationSchema), applicationController.updateApplication)
  .delete(authorize(ROLES.ADMIN), applicationController.deleteApplication);

module.exports = router;
