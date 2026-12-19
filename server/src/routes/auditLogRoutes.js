const express = require('express');
const auditLogController = require('../controllers/auditLogController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { listAuditLogsQuerySchema } = require('../validators/auditLogValidator');

const router = express.Router();

router.use(protect);
router.get('/', validate(listAuditLogsQuerySchema, 'query'), auditLogController.listAuditLogs);

module.exports = router;
