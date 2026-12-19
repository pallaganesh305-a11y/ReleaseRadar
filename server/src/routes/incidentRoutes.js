const express = require('express');
const incidentController = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { objectIdParamSchema } = require('../validators/commonValidator');
const {
  createIncidentSchema,
  updateIncidentSchema,
  addInvestigationNoteSchema,
  listIncidentsQuerySchema,
} = require('../validators/incidentValidator');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(validate(listIncidentsQuerySchema, 'query'), incidentController.listIncidents)
  .post(validate(createIncidentSchema), incidentController.createIncident);

router
  .route('/:id')
  .all(validate(objectIdParamSchema, 'params'))
  .get(incidentController.getIncidentById)
  .patch(validate(updateIncidentSchema), incidentController.updateIncident);

router.post(
  '/:id/notes',
  validate(objectIdParamSchema, 'params'),
  validate(addInvestigationNoteSchema),
  incidentController.addInvestigationNote
);

module.exports = router;
