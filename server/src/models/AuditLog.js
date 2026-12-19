const mongoose = require('mongoose');
const { AUDIT_ENTITY_TYPES } = require('../utils/constants');

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    entityType: {
      type: String,
      enum: AUDIT_ENTITY_TYPES,
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

function rejectAuditLogMutation(next) {
  if (this.getOptions()?.allowAuditCleanup !== true) {
    const error = new Error('Audit log records are immutable.');
    error.statusCode = 403;
    return next(error);
  }
  return next();
}

auditLogSchema.pre('save', function protectAuditLogSave(next) {
  if (!this.isNew) {
    const error = new Error('Audit log records are immutable.');
    error.statusCode = 403;
    return next(error);
  }
  return next();
});

[
  'updateOne',
  'updateMany',
  'replaceOne',
  'findOneAndUpdate',
  'findByIdAndUpdate',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
  'findByIdAndDelete',
].forEach((hookName) => {
  auditLogSchema.pre(hookName, rejectAuditLogMutation);
});

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
