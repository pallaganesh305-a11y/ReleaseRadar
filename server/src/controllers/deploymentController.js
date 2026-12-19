const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const deploymentService = require('../services/deploymentService');

const createDeployment = asyncHandler(async (req, res) => {
  const deployment = await deploymentService.createDeployment(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Deployment record created successfully.',
    data: { deployment },
  });
});

const listDeployments = asyncHandler(async (req, res) => {
  const { items, meta } = await deploymentService.listDeployments(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployments retrieved successfully.',
    data: { deployments: items },
    meta,
  });
});

const getDeploymentById = asyncHandler(async (req, res) => {
  const deployment = await deploymentService.getDeploymentById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment details retrieved successfully.',
    data: { deployment },
  });
});

const updateDeploymentStatus = asyncHandler(async (req, res) => {
  const deployment = await deploymentService.updateDeploymentStatus(
    req.params.id,
    req.body,
    req.user._id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Deployment status updated to ${deployment.status}.`,
    data: { deployment },
  });
});

module.exports = {
  createDeployment,
  listDeployments,
  getDeploymentById,
  updateDeploymentStatus,
};
