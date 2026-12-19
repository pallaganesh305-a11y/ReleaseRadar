const mongoose = require('mongoose');
const { ENVIRONMENTS, DEPLOYMENT_STATUSES } = require('../utils/constants');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const deploymentSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application is required'],
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment is required'],
    },
    version: {
      type: String,
      required: [true, 'Version number is required'],
      trim: true,
      maxlength: [40, 'Version cannot exceed 40 characters'],
    },
    commitId: {
      type: String,
      required: [true, 'Commit ID is required'],
      trim: true,
      minlength: [6, 'Commit ID must be at least 6 characters'],
      maxlength: [64, 'Commit ID cannot exceed 64 characters'],
    },
    description: {
      type: String,
      required: [true, 'Deployment description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      default: 'Pending',
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: [1000, 'Failure reason cannot exceed 1000 characters'],
      default: '',
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

deploymentSchema.pre('validate', function validateFailureReason(next) {
  if (this.status === 'Failed' && (!this.failureReason || !this.failureReason.trim())) {
    this.invalidate('failureReason', 'A failure reason is required when deployment status is Failed');
  }
  next();
});

deploymentSchema.index({ application: 1, environment: 1, createdAt: -1 });
deploymentSchema.index({ status: 1, createdAt: -1 });
deploymentSchema.index({ deployedBy: 1 });

module.exports = mongoose.model('Deployment', deploymentSchema);
