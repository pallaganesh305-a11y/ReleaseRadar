const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboardService');

const getStats = asyncHandler(async (_req, res) => {
  const stats = await dashboardService.getDashboardStats();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard metrics retrieved successfully.',
    data: stats,
  });
});

module.exports = {
  getStats,
};
