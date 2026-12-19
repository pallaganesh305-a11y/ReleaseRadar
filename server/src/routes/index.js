const express = require('express');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const applicationRoutes = require('./applicationRoutes');
const deploymentRoutes = require('./deploymentRoutes');
const incidentRoutes = require('./incidentRoutes');
const changeRequestRoutes = require('./changeRequestRoutes');
const environmentRoutes = require('./environmentRoutes');
const auditLogRoutes = require('./auditLogRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'ReleaseRadar API is operational',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/applications', applicationRoutes);
router.use('/deployments', deploymentRoutes);
router.use('/incidents', incidentRoutes);
router.use('/change-requests', changeRequestRoutes);
router.use('/environments', environmentRoutes);
router.use('/audit-logs', auditLogRoutes);

module.exports = router;
