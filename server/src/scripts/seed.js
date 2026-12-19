const { connectDatabase, disconnectDatabase } = require('../config/db');
const User = require('../models/User');
const Application = require('../models/Application');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const ChangeRequest = require('../models/ChangeRequest');
const Environment = require('../models/Environment');
const AuditLog = require('../models/AuditLog');
const { initializeEnvironmentsForApp, syncEnvironmentFromDeployment } = require('../services/environmentService');

function daysAgo(days, hoursOffset = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hoursOffset, 15, 0, 0);
  return date;
}

async function seedDatabase({ silent = false } = {}) {
  const log = (...args) => {
    if (!silent) console.log(...args);
  };

  log('[SEED] Clearing existing collections...');
  await Promise.all([
    AuditLog.deleteMany({}, { allowAuditCleanup: true }),
    ChangeRequest.deleteMany({}),
    Incident.deleteMany({}),
    Deployment.deleteMany({}),
    Environment.deleteMany({}),
    Application.deleteMany({}),
    User.deleteMany({}),
  ]);

  log('[SEED] Creating demo users...');
  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@releaseradar.dev',
    password: 'Admin@1234',
    role: 'Admin',
    jobTitle: 'Platform Engineering Lead',
    lastLoginAt: daysAgo(0, 9),
  });

  const dev1 = await User.create({
    name: 'Riya Sharma',
    email: 'dev@releaseradar.dev',
    password: 'Dev@1234',
    role: 'Developer',
    jobTitle: 'Senior Backend Engineer',
    lastLoginAt: daysAgo(0, 8),
  });

  const dev2 = await User.create({
    name: 'Maya Lin',
    email: 'maya.lin@releaseradar.dev',
    password: 'Dev@1234',
    role: 'Developer',
    jobTitle: 'Site Reliability Engineer',
    lastLoginAt: daysAgo(1, 14),
  });

  log('[SEED] Creating applications and environments...');
  const apps = await Application.insertMany([
    {
      name: 'BillingCore API',
      description:
        'Core subscription billing, invoicing, and payment webhook reconciliation microservice.',
      repositoryUrl: 'https://github.com/frigga-labs/billingcore-api',
      techStack: ['Node.js', 'Express', 'MongoDB', 'Stripe SDK'],
      owner: dev1._id,
      createdBy: admin._id,
    },
    {
      name: 'PulseAuth Gateway',
      description:
        'Centralized identity federation, JWT token issuer, and RBAC policy enforcement service.',
      repositoryUrl: 'https://github.com/frigga-labs/pulseauth-gateway',
      techStack: ['Node.js', 'JWT', 'Redis', 'Docker'],
      owner: admin._id,
      createdBy: admin._id,
    },
    {
      name: 'ReleaseRadar Console',
      description:
        'Frontend operations portal for release tracking, incident triage, and audit compliance.',
      repositoryUrl: 'https://github.com/frigga-labs/releaseradar-console',
      techStack: ['React', 'Vite', 'Tailwind CSS', 'Recharts'],
      owner: dev2._id,
      createdBy: dev1._id,
    },
    {
      name: 'NotifyStream Worker',
      description:
        'Asynchronous email, Slack, and webhook notification dispatcher for platform alerts.',
      repositoryUrl: 'https://github.com/frigga-labs/notifystream-worker',
      techStack: ['Node.js', 'BullMQ', 'MongoDB', 'TypeScript'],
      owner: dev1._id,
      createdBy: dev2._id,
    },
  ]);

  for (const app of apps) {
    await initializeEnvironmentsForApp(app._id);
  }

  const [billing, auth, consoleApp, notify] = apps;

  log('[SEED] Creating deployment records...');
  const deploymentFixtures = [
    {
      application: billing._id,
      environment: 'Development',
      version: 'v2.4.0',
      commitId: 'a91f3c8d',
      description: 'Add idempotency key validation for renewal webhooks',
      status: 'Successful',
      deployedBy: dev1._id,
      createdAt: daysAgo(9, 10),
      startedAt: daysAgo(9, 10),
      completedAt: daysAgo(9, 10),
    },
    {
      application: billing._id,
      environment: 'Staging',
      version: 'v2.4.0',
      commitId: 'a91f3c8d',
      description: 'Promote renewal webhook idempotency patch to staging',
      status: 'Successful',
      deployedBy: dev1._id,
      createdAt: daysAgo(7, 11),
      startedAt: daysAgo(7, 11),
      completedAt: daysAgo(7, 11),
    },
    {
      application: billing._id,
      environment: 'Production',
      version: 'v2.4.1',
      commitId: 'c42b8e11',
      description: 'Production release for prorated invoice tax calculation',
      status: 'Failed',
      failureReason:
        'Database migration timed out acquiring index lock on invoices_2026 collection',
      deployedBy: dev1._id,
      createdAt: daysAgo(5, 16),
      startedAt: daysAgo(5, 16),
      completedAt: daysAgo(5, 16),
    },
    {
      application: billing._id,
      environment: 'Production',
      version: 'v2.4.2',
      commitId: 'e77d190a',
      description: 'Hotfix release with online background index creation',
      status: 'Successful',
      deployedBy: admin._id,
      createdAt: daysAgo(4, 12),
      startedAt: daysAgo(4, 12),
      completedAt: daysAgo(4, 12),
    },
    {
      application: auth._id,
      environment: 'Staging',
      version: 'v1.9.0',
      commitId: '882a10fb',
      description: 'Rotate RS256 signing key schedule and refresh token hardening',
      status: 'Successful',
      deployedBy: admin._id,
      createdAt: daysAgo(6, 15),
      startedAt: daysAgo(6, 15),
      completedAt: daysAgo(6, 15),
    },
    {
      application: auth._id,
      environment: 'Production',
      version: 'v1.9.0',
      commitId: '882a10fb',
      description: 'Roll out RS256 key rotation support to production gateway',
      status: 'Rolled Back',
      deployedBy: admin._id,
      createdAt: daysAgo(3, 18),
      startedAt: daysAgo(3, 18),
      completedAt: daysAgo(3, 19),
    },
    {
      application: consoleApp._id,
      environment: 'Development',
      version: 'v1.3.0',
      commitId: '5b41e09c',
      description: 'Introduce incident timeline UI and trend chart optimizations',
      status: 'Successful',
      deployedBy: dev2._id,
      createdAt: daysAgo(3, 11),
      startedAt: daysAgo(3, 11),
      completedAt: daysAgo(3, 11),
    },
    {
      application: consoleApp._id,
      environment: 'Staging',
      version: 'v1.3.1',
      commitId: '7d93ab22',
      description: 'Deploy release readiness checklist updates to staging',
      status: 'Successful',
      deployedBy: dev2._id,
      createdAt: daysAgo(2, 13),
      startedAt: daysAgo(2, 13),
      completedAt: daysAgo(2, 13),
    },
    {
      application: notify._id,
      environment: 'Staging',
      version: 'v3.1.0',
      commitId: '11fe89c4',
      description: 'Upgrade BullMQ queue retry backoff strategy for Slack webhooks',
      status: 'Failed',
      failureReason:
        'Missing SLACK_SIGNING_SECRET environment variable during worker bootstrap check',
      deployedBy: dev2._id,
      createdAt: daysAgo(1, 15),
      startedAt: daysAgo(1, 15),
      completedAt: daysAgo(1, 15),
    },
    {
      application: notify._id,
      environment: 'Development',
      version: 'v3.1.1',
      commitId: '40ca9d71',
      description: 'Add fallback config validation before queue worker startup',
      status: 'In Progress',
      deployedBy: dev1._id,
      createdAt: daysAgo(0, 9),
      startedAt: daysAgo(0, 9),
    },
    {
      application: consoleApp._id,
      environment: 'Production',
      version: 'v1.3.1',
      commitId: '7d93ab22',
      description: 'Scheduled production rollout of ReleaseRadar Console v1.3.1',
      status: 'Pending',
      deployedBy: admin._id,
      createdAt: daysAgo(0, 11),
    },
  ];

  const createdDeployments = [];
  for (const item of deploymentFixtures) {
    const dep = await Deployment.create({
      ...item,
      statusHistory: [
        {
          status: item.status,
          changedBy: item.deployedBy,
          note:
            item.status === 'Failed'
              ? item.failureReason
              : `Deployment recorded as ${item.status}`,
          changedAt: item.createdAt,
        },
      ],
    });
    createdDeployments.push(dep);
    await syncEnvironmentFromDeployment(dep);
  }

  const failedBillingDep = createdDeployments[2];
  const rolledBackAuthDep = createdDeployments[5];
  const failedNotifyDep = createdDeployments[8];

  log('[SEED] Creating incidents...');
  const incident1 = await Incident.create({
    title: 'BillingCore v2.4.1 migration lock timeout in Production',
    description:
      'Deployment v2.4.1 failed during pre-release migration step due to blocking index creation on invoices_2026.',
    application: billing._id,
    deployment: failedBillingDep._id,
    severity: 'High',
    status: 'Resolved',
    reportedBy: dev1._id,
    assignedTo: admin._id,
    investigationNotes: [
      {
        note: 'Confirmed MongoDB index build was foregrounded without background flag.',
        addedBy: admin._id,
        addedAt: daysAgo(5, 17),
      },
      {
        note: 'Prepared v2.4.2 patch switching migration script to non-blocking index build.',
        addedBy: dev1._id,
        addedAt: daysAgo(4, 10),
      },
    ],
    resolutionDetails:
      'Deployed v2.4.2 with online index creation and verified invoice processing latency returned to normal.',
    resolvedBy: admin._id,
    resolvedAt: daysAgo(4, 13),
    createdAt: daysAgo(5, 16),
  });

  const incident2 = await Incident.create({
    title: 'NotifyStream staging worker crash on missing SLACK_SIGNING_SECRET',
    description:
      'NotifyStream Worker v3.1.0 exited immediately on startup in Staging after healthcheck failed.',
    application: notify._id,
    deployment: failedNotifyDep._id,
    severity: 'Critical',
    status: 'Investigating',
    reportedBy: dev2._id,
    assignedTo: dev1._id,
    investigationNotes: [
      {
        note: 'Verified staging secret vault key was renamed during Q4 rotation; preparing config patch.',
        addedBy: dev1._id,
        addedAt: daysAgo(1, 16),
      },
    ],
    createdAt: daysAgo(1, 15),
  });

  const incident3 = await Incident.create({
    title: 'Elevated 401 token validation errors after PulseAuth v1.9.0 rollout',
    description:
      'Edge cache served stale JWKS keys for 4 minutes following production key rotation.',
    application: auth._id,
    deployment: rolledBackAuthDep._id,
    severity: 'Medium',
    status: 'Open',
    reportedBy: admin._id,
    assignedTo: dev2._id,
    createdAt: daysAgo(3, 19),
  });

  log('[SEED] Creating change requests...');
  const cr1 = await ChangeRequest.create({
    title: 'Enable multi-region read preference for BillingCore Production',
    requestedChanges:
      'Update MongoDB connection string readPreference to secondaryPreferred for reporting endpoints.',
    reason: 'Reduce primary replica set CPU saturation during end-of-month invoice exports.',
    application: billing._id,
    targetEnvironment: 'Production',
    status: 'Pending',
    requestedBy: dev1._id,
    createdAt: daysAgo(1, 10),
  });

  const cr2 = await ChangeRequest.create({
    title: 'Promote ReleaseRadar Console v1.3.1 to Production',
    requestedChanges:
      'Deploy verified staging build 7d93ab22 containing incident timeline and audit filters.',
    reason: 'Required for weekly engineering operations review and SLA tracking.',
    application: consoleApp._id,
    targetEnvironment: 'Production',
    status: 'Approved',
    requestedBy: dev2._id,
    approvalDetails: {
      approver: admin._id,
      decision: 'Approved',
      comment: 'Staging verification and accessibility checks passed. Approved for production window.',
      decidedAt: daysAgo(0, 10),
    },
    createdAt: daysAgo(2, 16),
  });

  const cr3 = await ChangeRequest.create({
    title: 'Increase NotifyStream worker concurrency from 10 to 50',
    requestedChanges: 'Adjust BullMQ worker concurrency parameter in Staging.',
    reason: 'Attempt to clear alert queue spikes faster.',
    application: notify._id,
    targetEnvironment: 'Staging',
    status: 'Rejected',
    requestedBy: dev1._id,
    approvalDetails: {
      approver: admin._id,
      decision: 'Rejected',
      comment: 'Resolve the missing secret startup incident (v3.1.0) before increasing concurrency.',
      decidedAt: daysAgo(1, 17),
    },
    createdAt: daysAgo(1, 14),
  });

  log('[SEED] Creating audit log trail...');
  await AuditLog.insertMany([
    {
      user: admin._id,
      action: 'APPLICATION_CREATED',
      entityType: 'Application',
      entityId: billing._id,
      description: `Registered application "${billing.name}"`,
      timestamp: daysAgo(10, 9),
    },
    {
      user: dev1._id,
      action: 'DEPLOYMENT_CREATED',
      entityType: 'Deployment',
      entityId: failedBillingDep._id,
      description: `Created deployment v2.4.1 for "BillingCore API" (Production) with status Failed`,
      timestamp: daysAgo(5, 16),
    },
    {
      user: dev1._id,
      action: 'INCIDENT_CREATED',
      entityType: 'Incident',
      entityId: incident1._id,
      description: `Reported High incident "${incident1.title}" linked to deployment v2.4.1`,
      timestamp: daysAgo(5, 16),
    },
    {
      user: admin._id,
      action: 'INCIDENT_RESOLVED',
      entityType: 'Incident',
      entityId: incident1._id,
      description: `Resolved incident "${incident1.title}" (BillingCore API)`,
      timestamp: daysAgo(4, 13),
    },
    {
      user: dev2._id,
      action: 'DEPLOYMENT_STATUS_UPDATED',
      entityType: 'Deployment',
      entityId: failedNotifyDep._id,
      description: `Deployment v3.1.0 for "NotifyStream Worker" (Staging) marked Failed`,
      timestamp: daysAgo(1, 15),
    },
    {
      user: dev2._id,
      action: 'INCIDENT_CREATED',
      entityType: 'Incident',
      entityId: incident2._id,
      description: `Reported Critical incident "${incident2.title}" linked to deployment v3.1.0`,
      timestamp: daysAgo(1, 15),
    },
    {
      user: admin._id,
      action: 'CHANGE_REQUEST_REJECTED',
      entityType: 'ChangeRequest',
      entityId: cr3._id,
      description: `Rejected change request "${cr3.title}" for "NotifyStream Worker" (Staging)`,
      timestamp: daysAgo(1, 17),
    },
    {
      user: admin._id,
      action: 'CHANGE_REQUEST_APPROVED',
      entityType: 'ChangeRequest',
      entityId: cr2._id,
      description: `Approved change request "${cr2.title}" for "ReleaseRadar Console" (Production)`,
      timestamp: daysAgo(0, 10),
    },
    {
      user: dev1._id,
      action: 'CHANGE_REQUEST_CREATED',
      entityType: 'ChangeRequest',
      entityId: cr1._id,
      description: `Submitted change request "${cr1.title}" for "BillingCore API" (Production)`,
      timestamp: daysAgo(1, 10),
    },
    {
      user: admin._id,
      action: 'INCIDENT_CREATED',
      entityType: 'Incident',
      entityId: incident3._id,
      description: `Reported Medium incident "${incident3.title}" for "PulseAuth Gateway"`,
      timestamp: daysAgo(3, 19),
    },
  ]);

  log('[SEED] Database seeded successfully!');
  log('[SEED] Demo Accounts:');
  log('       Admin:     admin@releaseradar.dev / Admin@1234');
  log('       Developer: dev@releaseradar.dev   / Dev@1234');
}

if (require.main === module) {
  connectDatabase()
    .then(() => seedDatabase({ silent: false }))
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[SEED] Error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
