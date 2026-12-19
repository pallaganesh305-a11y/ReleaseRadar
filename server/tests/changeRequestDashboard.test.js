const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Environment = require('../src/models/Environment');

async function createUserAndLogin(role, email) {
  await User.create({
    name: `${role} Tester`,
    email,
    password: 'Password123!',
    role,
  });

  const res = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123!',
  });

  return res.body.data.token;
}

describe('Change Requests, Environments & Dashboard Calculations', () => {
  test('enforces Admin-only approval on change requests and updates dashboard metrics', async () => {
    const adminToken = await createUserAndLogin('Admin', 'admin-cr@example.com');
    const devToken = await createUserAndLogin('Developer', 'dev-cr@example.com');

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        name: 'Inventory Service',
        description: 'Warehouse inventory synchronization API',
        repositoryUrl: 'https://github.com/org/inventory-service',
        techStack: ['Node.js', 'MongoDB'],
      });
    const appId = appRes.body.data.application._id;

    await Environment.deleteOne({ application: appId, name: 'Production' });
    const missingEnvironmentRes = await request(app)
      .post('/api/change-requests')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Missing environment change',
        requestedChanges: 'Attempt an environment change',
        reason: 'Validate missing environment handling',
        application: appId,
        targetEnvironment: 'Production',
      });
    expect(missingEnvironmentRes.status).toBe(400);
    expect(missingEnvironmentRes.body.message).toContain(
      'Target environment "Production" is not configured'
    );

    await Environment.create({
      application: appId,
      name: 'Production',
      deploymentStatus: 'Not Deployed',
    });

    // Developer submits change request
    const crRes = await request(app)
      .post('/api/change-requests')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Increase DB connection pool size',
        requestedChanges: 'Raise maxPoolSize from 20 to 50 in Production',
        reason: 'Prevent connection queuing during flash sales',
        application: appId,
        targetEnvironment: 'Production',
      });
    expect(crRes.status).toBe(201);
    const crId = crRes.body.data.changeRequest._id;

    // Developer cannot approve change request (403 Forbidden)
    const devApprove = await request(app)
      .patch(`/api/change-requests/${crId}/review`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ decision: 'Approved', comment: 'Self approving' });
    expect(devApprove.status).toBe(403);

    // Admin approves change request
    const adminApprove = await request(app)
      .patch(`/api/change-requests/${crId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Approved', comment: 'Verified load test metrics' });
    expect(adminApprove.status).toBe(200);
    expect(adminApprove.body.data.changeRequest.status).toBe('Approved');
    expect(adminApprove.body.data.changeRequest.approvalDetails.decision).toBe('Approved');

    // Reviewing already decided change request returns 400
    const reReview = await request(app)
      .patch(`/api/change-requests/${crId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Rejected' });
    expect(reReview.status).toBe(400);

    // Create 1 Successful and 1 Failed deployment to verify dashboard percentage calculation (50%)
    await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        application: appId,
        environment: 'Staging',
        version: 'v1.0.0',
        commitId: '111111aa',
        description: 'Staging release',
        status: 'Successful',
      });

    await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        application: appId,
        environment: 'Production',
        version: 'v1.0.1',
        commitId: '222222bb',
        description: 'Production release',
        status: 'Failed',
        failureReason: 'Smoke test failed',
      });

    const dashRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.metrics.totalApplications).toBe(1);
    expect(dashRes.body.data.metrics.totalDeployments).toBe(2);
    expect(dashRes.body.data.metrics.successfulDeployments).toBe(1);
    expect(dashRes.body.data.metrics.failedDeployments).toBe(1);
    expect(dashRes.body.data.metrics.deploymentSuccessRate).toBe(50);

    // Environments reflect Staging = Successful, Production = Failed
    const envRes = await request(app)
      .get(`/api/environments?application=${appId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(envRes.status).toBe(200);
    expect(envRes.body.data.environments).toHaveLength(3);

    const prodEnv = envRes.body.data.environments.find((e) => e.name === 'Production');
    expect(prodEnv.deploymentStatus).toBe('Failed');
    expect(prodEnv.currentVersion).toBe('v1.0.1');

    // Update environment notes
    const noteUpdate = await request(app)
      .patch(`/api/environments/${prodEnv._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ notes: 'Simulated production release target' });
    expect(noteUpdate.status).toBe(200);
    expect(noteUpdate.body.data.environment.notes).toBe('Simulated production release target');

    // Test change request rejection workflow
    const crRejectCreate = await request(app)
      .post('/api/change-requests')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Disable rate limiting in staging',
        requestedChanges: 'Set AUTH_RATE_LIMIT_MAX to 10000',
        reason: 'Load testing experiment',
        application: appId,
        targetEnvironment: 'Staging',
      });
    expect(crRejectCreate.status).toBe(201);
    const crRejectId = crRejectCreate.body.data.changeRequest._id;

    const adminReject = await request(app)
      .patch(`/api/change-requests/${crRejectId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Rejected', comment: 'Use dedicated load-test environment instead' });
    expect(adminReject.status).toBe(200);
    expect(adminReject.body.data.changeRequest.status).toBe('Rejected');
    expect(adminReject.body.data.changeRequest.approvalDetails.decision).toBe('Rejected');

    // Audit logs endpoint returns recorded actions and rejects write attempts
    const auditRes = await request(app)
      .get('/api/audit-logs?entityType=ChangeRequest')
      .set('Authorization', `Bearer ${devToken}`);
    expect(auditRes.status).toBe(200);
    const actions = auditRes.body.data.auditLogs.map((l) => l.action);
    expect(actions).toContain('CHANGE_REQUEST_APPROVED');
    expect(actions).toContain('CHANGE_REQUEST_REJECTED');

    const auditPostBlocked = await request(app)
      .post('/api/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'FAKE' });
    expect(auditPostBlocked.status).toBe(404);
  });

  test('returns 400 for malformed ObjectId parameters', async () => {
    const devToken = await createUserAndLogin('Developer', 'dev-badid@example.com');
    const res = await request(app)
      .get('/api/applications/not-a-valid-object-id')
      .set('Authorization', `Bearer ${devToken}`);
    expect(res.status).toBe(400);
  });
});
