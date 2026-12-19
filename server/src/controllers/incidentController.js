const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const incidentService = require('../services/incidentService');

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident reported successfully.',
    data: { incident },
  });
});

const listIncidents = asyncHandler(async (req, res) => {
  const { items, meta } = await incidentService.listIncidents(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incidents retrieved successfully.',
    data: { incidents: items },
    meta,
  });
});

const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident details retrieved successfully.',
    data: { incident },
  });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(req.params.id, req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident updated successfully.',
    data: { incident },
  });
});

const addInvestigationNote = asyncHandler(async (req, res) => {
  const incident = await incidentService.addInvestigationNote(
    req.params.id,
    req.body,
    req.user._id
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Investigation note added successfully.',
    data: { incident },
  });
});

module.exports = {
  createIncident,
  listIncidents,
  getIncidentById,
  updateIncident,
  addInvestigationNote,
};
