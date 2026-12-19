const mongoose = require('mongoose');
const { ENVIRONMENTS, CHANGE_REQUEST_STATUSES } = require('../utils/constants');

const changeRequestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Change request title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    requestedChanges: {
      type: String,
      required: [true, 'Requested changes description is required'],
      trim: true,
      maxlength: [2000, 'Requested changes cannot exceed 2000 characters'],
    },
    reason: {
      type: String,
      required: [true, 'Business or technical reason is required'],
      trim: true,
      maxlength: [1500, 'Reason cannot exceed 1500 characters'],
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Affected application is required'],
    },
    targetEnvironment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Target environment is required'],
    },
    status: {
      type: String,
      enum: CHANGE_REQUEST_STATUSES,
      default: 'Pending',
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvalDetails: {
      approver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      decision: {
        type: String,
        enum: ['Approved', 'Rejected', null],
        default: null,
      },
      comment: {
        type: String,
        trim: true,
        maxlength: [1000, 'Approval comment cannot exceed 1000 characters'],
        default: '',
      },
      decidedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

changeRequestSchema.index({ status: 1, createdAt: -1 });
changeRequestSchema.index({ application: 1, targetEnvironment: 1 });
changeRequestSchema.index({ requestedBy: 1 });

module.exports = mongoose.model('ChangeRequest', changeRequestSchema);
