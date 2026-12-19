const mongoose = require('mongoose');
const { INCIDENT_SEVERITIES, INCIDENT_STATUSES } = require('../utils/constants');
const Deployment = require('./Deployment');

const investigationNoteSchema = new mongoose.Schema(
  {
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1500, 'Investigation note cannot exceed 1500 characters'],
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [150, 'Incident title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Associated application is required'],
    },
    deployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      default: null,
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'Open',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    investigationNotes: {
      type: [investigationNoteSchema],
      default: [],
    },
    resolutionDetails: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution details cannot exceed 2000 characters'],
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.pre('validate', function validateResolution(next) {
  if (
    (this.status === 'Resolved' || this.status === 'Closed') &&
    (!this.resolutionDetails || !this.resolutionDetails.trim())
  ) {
    this.invalidate(
      'resolutionDetails',
      'Resolution details are required when marking an incident as Resolved or Closed'
    );
  }
  next();
});

incidentSchema.pre('validate', async function validateDeploymentApplication() {
  if (!this.deployment) {
    return;
  }

  const deployment = await Deployment.findById(this.deployment).select('application').lean();
  if (!deployment) {
    this.invalidate('deployment', 'Linked deployment record not found.');
    return;
  }

  const incidentApplicationId =
    this.application && this.application._id ? this.application._id : this.application;
  if (String(deployment.application) !== String(incidentApplicationId)) {
    this.invalidate(
      'deployment',
      'Linked deployment does not belong to the selected application.'
    );
  }
});

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ application: 1, createdAt: -1 });
incidentSchema.index({ deployment: 1 });
incidentSchema.index({ assignedTo: 1 });

module.exports = mongoose.model('Incident', incidentSchema);
