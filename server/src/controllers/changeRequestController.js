const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const changeRequestService = require('../services/changeRequestService');

const createChangeRequest = asyncHandler(async (req, res) => {
  const changeRequest = await changeRequestService.createChangeRequest(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Change request submitted successfully.',
    data: { changeRequest },
  });
});

const listChangeRequests = asyncHandler(async (req, res) => {
  const { items, meta } = await changeRequestService.listChangeRequests(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Change requests retrieved successfully.',
    data: { changeRequests: items },
    meta,
  });
});

const getChangeRequestById = asyncHandler(async (req, res) => {
  const changeRequest = await changeRequestService.getChangeRequestById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Change request retrieved successfully.',
    data: { changeRequest },
  });
});

const reviewChangeRequest = asyncHandler(async (req, res) => {
  const changeRequest = await changeRequestService.reviewChangeRequest(
    req.params.id,
    req.body,
    req.user._id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Change request ${changeRequest.status.toLowerCase()} successfully.`,
    data: { changeRequest },
  });
});

module.exports = {
  createChangeRequest,
  listChangeRequests,
  getChangeRequestById,
  reviewChangeRequest,
};
