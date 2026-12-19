const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');
const { recordAuditLog } = require('./auditLogService');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function registerUser({ name, email, password, jobTitle }) {
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role: ROLES.DEVELOPER,
    jobTitle: jobTitle || 'Software Engineer',
    lastLoginAt: new Date(),
  });

  await recordAuditLog({
    userId: user._id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    description: `New developer account registered for ${user.name} (${user.email})`,
  });

  const token = signToken(user);
  return {
    user: user.toJSON(),
    token,
  };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  await recordAuditLog({
    userId: user._id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    description: `${user.name} (${user.role}) logged into ReleaseRadar`,
  });

  const token = signToken(user);
  return {
    user: user.toJSON(),
    token,
  };
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User profile not found.', 404);
  }
  return user.toJSON();
}

async function updateProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.jobTitle !== undefined) user.jobTitle = updates.jobTitle;

  await user.save();
  return user.toJSON();
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();
  return { message: 'Password updated successfully.' };
}

async function listUsers() {
  return User.find({}, 'name email role jobTitle lastLoginAt createdAt')
    .sort({ name: 1 })
    .lean();
}

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  changePassword,
  listUsers,
};
