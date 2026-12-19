const mongoose = require('mongoose');
const { ENVIRONMENTS, ENVIRONMENT_STATUSES } = require('../utils/constants');

const environmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment name is required'],
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Associated application is required'],
    },
    currentVersion: {
      type: String,
      trim: true,
      default: 'Not Deployed',
    },
    lastDeployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      default: null,
    },
    lastDeployedAt: {
      type: Date,
      default: null,
    },
    deploymentStatus: {
      type: String,
      enum: ENVIRONMENT_STATUSES,
      default: 'Not Deployed',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

environmentSchema.index({ application: 1, name: 1 }, { unique: true });
environmentSchema.index({ name: 1 });

module.exports = mongoose.model('Environment', environmentSchema);
