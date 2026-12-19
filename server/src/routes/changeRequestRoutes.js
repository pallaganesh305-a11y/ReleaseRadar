const express = require('express');
const changeRequestController = require('../controllers/changeRequestController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');
const { objectIdParamSchema } = require('../validators/commonValidator');
const {
  createChangeRequestSchema,
  reviewChangeRequestSchema,
  listChangeRequestsQuerySchema,
} = require('../validators/changeRequestValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(validate(listChangeRequestsQuerySchema, 'query'), changeRequestController.listChangeRequests)
  .post(validate(createChangeRequestSchema), changeRequestController.createChangeRequest);

router.get(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  changeRequestController.getChangeRequestById
);
router.patch(
  '/:id/review',
  validate(objectIdParamSchema, 'params'),
  authorize(ROLES.ADMIN),
  validate(reviewChangeRequestSchema),
  changeRequestController.reviewChangeRequest
);

module.exports = router;
