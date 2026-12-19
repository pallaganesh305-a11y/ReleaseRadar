const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const applicationService = require('../services/applicationService');

const createApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.createApplication(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Application registered successfully.',
    data: { application },
  });
});

const listApplications = asyncHandler(async (req, res) => {
  const { items, meta } = await applicationService.listApplications(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Applications retrieved successfully.',
    data: { applications: items },
    meta,
  });
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await applicationService.getApplicationById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application details retrieved successfully.',
    data: { application },
  });
});

const updateApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplication(
    req.params.id,
    req.body,
    req.user
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application updated successfully.',
    data: { application },
  });
});

const deleteApplication = asyncHandler(async (req, res) => {
  const result = await applicationService.deleteApplication(req.params.id, req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application deleted successfully.',
    data: result,
  });
});

module.exports = {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  deleteApplication,
};
