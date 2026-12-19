const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Application name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Application name must be at least 2 characters'],
      maxlength: [100, 'Application name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Application description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    repositoryUrl: {
      type: String,
      required: [true, 'Repository URL is required'],
      trim: true,
      match: [/^https?:\/\/.+/i, 'Repository URL must start with http:// or https://'],
    },
    techStack: {
      type: [String],
      required: [true, 'At least one technology is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Technology stack must contain at least one item',
      },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Application owner is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ owner: 1 });
applicationSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Application', applicationSchema);
