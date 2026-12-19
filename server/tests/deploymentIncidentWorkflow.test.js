const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Application = require('../src/models/Application');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');
const AuditLog = require('../src/models/AuditLog');
const Environment = require('../src/models/Environment');

async function createUserAndLogin(role, email, name) {
  const user = await User.create({
    name,
    email,
    password: 'Password123!',
    role,
  });

  const res = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123!',
  });

  return { token: res.body.data.token, user };
}

describe('Deployment Failure to Incident Resolution Workflow', () => {
  test('rejects mismatched incident/deployment references and accepts matching references', async () => {
    const { user } = await createUserAndLogin('Developer', 'incident-model@example.com', 'Incident Model');

    const firstApplication = await Application.create({
      name: 'First Incident App',
      description: 'First application',
      repositoryUrl: 'https://github.com/org/first-incident-app',
      techStack: ['Node.js'],
      owner: user._id,
      createdBy: user._id,
    });
    const secondApplication = await Application.create({
      name: 'Second Incident App',
      description: 'Second application',
      repositoryUrl: 'https://github.com/org/second-incident-app',
      techStack: ['Node.js'],
      owner: user._id,
      createdBy: user._id,
    });
    const deployment = await Deployment.create({
      application: firstApplication._id,
      environment: 'Production',
      version: 'v1.0.0',
      commitId: '111111aa',
      description: 'Matching deployment',
      deployedBy: user._id,
    });

    await expect(
      Incident.create({
        title: 'Mismatched deployment incident',
        description: 'Deployment belongs to another application',
        application: secondApplication._id,
        deployment: deployment._id,
        severity: 'High',
        reportedBy: user._id,
      })
    ).rejects.toMatchObject({
      name: 'ValidationError',
    });

    const validIncident = await Incident.create({
      title: 'Matching deployment incident',
      description: 'Deployment belongs to the selected application',
      application: firstApplication._id,
      deployment: deployment._id,
      severity: 'High',
      reportedBy: user._id,
    });
    expect(validIncident.application.toString()).toBe(firstApplication._id.toString());
    expect(validIncident.deployment.toString()).toBe(deployment._id.toString());
  });

  test('validates failed deployment reason and invalid status transitions', async () => {
    const { token } = await createUserAndLogin('Developer', 'dev1@example.com', 'Dev One');

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Orders API',
        description: 'Order processing service',
        repositoryUrl: 'https://github.com/org/orders-api',
        techStack: ['Node.js', 'Express', 'MongoDB'],
      });
    const applicationId = appRes.body.data.application._id;

    // 1. Create deployment (defaults to Pending)
    const depRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        application: applicationId,
        environment: 'Production',
        version: 'v1.2.0',
        commitId: 'f4e3d2c1',
        description: 'Deploy order tax calculation update',
      });
    expect(depRes.status).toBe(201);
    const deploymentId = depRes.body.data.deployment._id;
    expect(depRes.body.data.deployment.status).toBe('Pending');

    // Invalid transition Pending -> Successful directly should fail
    const invalidTransition = await request(app)
      .patch(`/api/deployments/${deploymentId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Successful' });
    expect(invalidTransition.status).toBe(400);

    // 2. Pending -> In Progress
    const inProgressRes = await request(app)
      .patch(`/api/deployments/${deploymentId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'In Progress' });
    expect(inProgressRes.status).toBe(200);
    expect(inProgressRes.body.data.deployment.status).toBe('In Progress');

    // Marking Failed without failureReason must be rejected
    const missingReasonRes = await request(app)
      .patch(`/api/deployments/${deploymentId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Failed' });
    expect(missingReasonRes.status).toBe(400);

    // 3. In Progress -> Failed with failureReason
    const failedRes = await request(app)
      .patch(`/api/deployments/${deploymentId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'Failed',
        failureReason: 'Redis connection pool exhausted during startup',
      });
    expect(failedRes.status).toBe(200);
    expect(failedRes.body.data.deployment.status).toBe('Failed');
    expect(failedRes.body.data.deployment.failureReason).toBe(
      'Redis connection pool exhausted during startup'
    );

    // Environment synced with Failed status
    const envDoc = await Environment.findOne({
      application: applicationId,
      name: 'Production',
    });
    expect(envDoc.deploymentStatus).toBe('Failed');
    expect(envDoc.currentVersion).toBe('v1.2.0');

    // Terminal state transition Failed -> Successful must fail
    const terminalRes = await request(app)
      .patch(`/api/deployments/${deploymentId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Successful' });
    expect(terminalRes.status).toBe(400);
  });

  test('executes full end-to-end deployment failure to resolved incident & audit trail', async () => {
    const { token: devToken, user: devUser } = await createUserAndLogin(
      'Developer',
      'sre@example.com',
      'SRE Engineer'
    );

    // Register application
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        name: 'Checkout Gateway',
        description: 'Handles checkout orchestration',
        repositoryUrl: 'https://github.com/org/checkout-gateway',
        techStack: ['React', 'Node.js', 'MongoDB'],
      });
    const appId = appRes.body.data.application._id;

    // 1. Create deployment (Pending)
    const depCreate = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        application: appId,
        environment: 'Production',
        version: 'v3.0.0',
        commitId: '987654ab',
        description: 'Release dynamic currency conversion',
      });
    const depId = depCreate.body.data.deployment._id;

    // 2. Move to In Progress
    await request(app)
      .patch(`/api/deployments/${depId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'In Progress' });

    // 3. Mark Failed with reason
    await request(app)
      .patch(`/api/deployments/${depId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        status: 'Failed',
        failureReason: 'Missing FX_API_KEY secret in production configuration',
      });

    // 4. Create linked incident assigned to developer
    const incCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Checkout v3.0.0 failed on missing FX_API_KEY',
        description: 'Deployment v3.0.0 aborted on healthcheck',
        application: appId,
        deployment: depId,
        severity: 'Critical',
        assignedTo: devUser._id.toString(),
      });
    expect(incCreate.status).toBe(201);
    const incId = incCreate.body.data.incident._id;
    expect(incCreate.body.data.incident.deployment._id).toBe(depId);

    // Dashboard should reflect 1 failed deployment & 1 open incident
    const dashOpen = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devToken}`);
    expect(dashOpen.body.data.metrics.failedDeployments).toBe(1);
    expect(dashOpen.body.data.metrics.openIncidents).toBe(1);

    // 5. Add investigation note (moves Open -> Investigating)
    const noteRes = await request(app)
      .post(`/api/incidents/${incId}/notes`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ note: 'Located missing vault key in production secret store' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.incident.status).toBe('Investigating');

    // Cannot resolve without resolutionDetails
    const badResolve = await request(app)
      .patch(`/api/incidents/${incId}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'Resolved' });
    expect(badResolve.status).toBe(400);

    // 6. Resolve incident with resolutionDetails
    const resolveRes = await request(app)
      .patch(`/api/incidents/${incId}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        status: 'Resolved',
        resolutionDetails: 'Provisioned FX_API_KEY in secrets manager and verified startup',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.incident.status).toBe('Resolved');
    expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();

    // Dashboard openIncidents drops back to 0
    const dashResolved = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devToken}`);
    expect(dashResolved.body.data.metrics.openIncidents).toBe(0);

    // Deployment detail shows linked incident
    const depDetail = await request(app)
      .get(`/api/deployments/${depId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(depDetail.body.data.deployment.linkedIncidents).toHaveLength(1);
    expect(depDetail.body.data.deployment.linkedIncidents[0].status).toBe('Resolved');

    // Audit log contains full trail
    const logs = await AuditLog.find().lean();
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('DEPLOYMENT_CREATED');
    expect(actions).toContain('DEPLOYMENT_STATUS_UPDATED');
    expect(actions).toContain('INCIDENT_CREATED');
    expect(actions).toContain('INCIDENT_RESOLVED');
  });
});
