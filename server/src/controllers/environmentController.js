const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const environmentService = require('../services/environmentService');

const listEnvironments = asyncHandler(async (req, res) => {
  const { items, meta } = await environmentService.listEnvironments(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Environments retrieved successfully.',
    data: { environments: items },
    meta,
  });
});

const updateEnvironmentNotes = asyncHandler(async (req, res) => {
  const environment = await environmentService.updateEnvironmentNotes(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Environment notes updated successfully.',
    data: { environment },
  });
});

module.exports = {
  listEnvironments,
  updateEnvironmentNotes,
};
