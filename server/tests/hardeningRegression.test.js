const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');
const Environment = require('../src/models/Environment');
const AuditLog = require('../src/models/AuditLog');

async function createUserAndLogin(role = 'Developer', email = 'reg@example.com') {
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

describe('Backend Hardening Regression Suite', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rejects environment synchronization failures instead of reporting deployment success', async () => {
    const token = await createUserAndLogin('Developer', 'sync-failure@example.com');
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Sync Failure App',
        description: 'Tests environment synchronization failure',
        repositoryUrl: 'https://github.com/org/sync-failure',
        techStack: ['Node.js'],
      });
    expect(appRes.status).toBe(201);
    const appId = appRes.body.data.application._id;

    jest
      .spyOn(Environment, 'findOneAndUpdate')
      .mockRejectedValue(new Error('simulated environment database failure'));

    const deploymentRes = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        application: appId,
        environment: 'Production',
        version: 'v1.0.0',
        commitId: 'sync1234',
        description: 'Deployment whose environment sync fails',
        status: 'Successful',
      });

    expect(deploymentRes.status).toBe(500);
    expect(deploymentRes.body.message).toContain('Environment synchronization failed');
  });

  test('protects audit logs from application updates and permits authorized cleanup', async () => {
    const token = await createUserAndLogin('Developer', 'audit-protection@example.com');
    const auditLog = await AuditLog.create({
      user: (await User.findOne({ email: 'audit-protection@example.com' }))._id,
      action: 'TEST_ACTION',
      entityType: 'Application',
      entityId: new (require('mongoose').Types.ObjectId)(),
      description: 'Immutable audit record',
    });

    await expect(
      AuditLog.findByIdAndUpdate(auditLog._id, { description: 'Changed' })
    ).rejects.toThrow('Audit log records are immutable');

    auditLog.description = 'Changed';
    await expect(auditLog.save()).rejects.toThrow('Audit log records are immutable');

    await expect(
      AuditLog.deleteMany({}, { allowAuditCleanup: true })
    ).resolves.toBeDefined();
    expect(await AuditLog.countDocuments()).toBe(0);

    void token;
  });

  test('escapes regex metacharacters safely in all 5 search endpoints', async () => {
    const token = await createUserAndLogin('Developer', 'regex-test@example.com');

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Gateway [v2] (Core)',
        description: 'Handles routing + regex chars .*?',
        repositoryUrl: 'https://github.com/org/gateway-v2',
        techStack: ['Node.js'],
      });
    expect(appRes.status).toBe(201);
    const appId = appRes.body.data.application._id;

    await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        application: appId,
        environment: 'Staging',
        version: 'v2.0+[rc1]',
        commitId: 'abc12345',
        description: 'Release (canary)',
      });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Timeout on [cache] node',
        description: 'Error matching .* pattern',
        application: appId,
        severity: 'Medium',
      });

    await request(app)
      .post('/api/change-requests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Update [pool] size (max)',
        requestedChanges: 'Increase limit to [100]',
        reason: 'Traffic spike',
        application: appId,
        targetEnvironment: 'Staging',
      });

    const malformedRegex = '[invalid(regex*+?';
    const literalSearch = '[v2]';

    const [appsBad, appsLiteral, depsBad, depsLiteral, incBad, crBad, auditBad] =
      await Promise.all([
        request(app)
          .get(`/api/applications?search=${encodeURIComponent(malformedRegex)}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/applications?search=${encodeURIComponent(literalSearch)}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/deployments?search=${encodeURIComponent(malformedRegex)}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/deployments?search=${encodeURIComponent('[rc1]')}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/incidents?search=${encodeURIComponent(malformedRegex)}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/change-requests?search=${encodeURIComponent(malformedRegex)}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .get(`/api/audit-logs?search=${encodeURIComponent(malformedRegex)}`)
          .set('Authorization', `Bearer ${token}`),
      ]);

    expect(appsBad.status).toBe(200);
    expect(appsBad.body.data.applications).toHaveLength(0);
    expect(appsLiteral.status).toBe(200);
    expect(appsLiteral.body.data.applications).toHaveLength(1);

    expect(depsBad.status).toBe(200);
    expect(depsLiteral.status).toBe(200);
    expect(depsLiteral.body.data.deployments).toHaveLength(1);

    expect(incBad.status).toBe(200);
    expect(crBad.status).toBe(200);
    expect(auditBad.status).toBe(200);
  });

  test('validates route :id params and query parameters with Zod', async () => {
    const token = await createUserAndLogin('Developer', 'zod-query@example.com');

    const badParamRes = await request(app)
      .get('/api/deployments/not-an-object-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badParamRes.status).toBe(400);
    expect(badParamRes.body.details?.[0]?.field).toBe('id');

    const badQueryStatus = await request(app)
      .get('/api/deployments?status=InvalidStatus')
      .set('Authorization', `Bearer ${token}`);
    expect(badQueryStatus.status).toBe(400);

    const badQueryAppId = await request(app)
      .get('/api/incidents?application=invalid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(badQueryAppId.status).toBe(400);

    const badQueryLimit = await request(app)
      .get('/api/applications?limit=9999')
      .set('Authorization', `Bearer ${token}`);
    expect(badQueryLimit.status).toBe(400);

    const arrayActionQuery = await request(app)
      .get('/api/audit-logs?action=USER_LOGIN&action=OTHER')
      .set('Authorization', `Bearer ${token}`);
    expect(arrayActionQuery.status).toBe(400);
  });

  test('returns 403 for disallowed CORS origins and allows configured origin', async () => {
    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://malicious.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.success).toBe(false);

    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowedRes.status).toBe(200);
  });

  test('prevents older deployments from overwriting newer environment state', async () => {
    const token = await createUserAndLogin('Developer', 'env-order@example.com');

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Order Guard App',
        description: 'Verifies environment ordering',
        repositoryUrl: 'https://github.com/org/order-guard',
        techStack: ['Node.js'],
      });
    const appId = appRes.body.data.application._id;

    // Older deployment starts in Pending
    const dep1Res = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        application: appId,
        environment: 'Production',
        version: 'v1.0.0',
        commitId: '111111aa',
        description: 'Older pending deployment',
        status: 'Pending',
      });
    const dep1Id = dep1Res.body.data.deployment._id;

    // Newer deployment succeeds on Production
    const dep2Res = await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        application: appId,
        environment: 'Production',
        version: 'v2.0.0',
        commitId: '222222bb',
        description: 'Newer successful deployment',
        status: 'Successful',
      });
    const dep2Id = dep2Res.body.data.deployment._id;

    // Transition older deployment to In Progress then Failed
    await request(app)
      .patch(`/api/deployments/${dep1Id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'In Progress' });
    await request(app)
      .patch(`/api/deployments/${dep1Id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Failed', failureReason: 'Late failure on superseded release' });

    let prodEnv = await Environment.findOne({ application: appId, name: 'Production' });
    expect(prodEnv.currentVersion).toBe('v2.0.0');
    expect(prodEnv.deploymentStatus).toBe('Successful');
    expect(String(prodEnv.lastDeployment)).toBe(dep2Id);

    // Updating the current (newer) deployment still syncs Environment
    await request(app)
      .patch(`/api/deployments/${dep2Id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Rolled Back' });

    prodEnv = await Environment.findOne({ application: appId, name: 'Production' });
    expect(prodEnv.currentVersion).toBe('v2.0.0');
    expect(prodEnv.deploymentStatus).toBe('Rolled Back');
  });

  test('short-circuits application aggregations when zero applications match', async () => {
    const token = await createUserAndLogin('Developer', 'short-circuit@example.com');

    const depAggSpy = jest.spyOn(Deployment, 'aggregate');
    const incAggSpy = jest.spyOn(Incident, 'aggregate');

    const res = await request(app)
      .get('/api/applications?search=DefinitelyNoMatch99999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.applications).toEqual([]);
    expect(depAggSpy).not.toHaveBeenCalled();
    expect(incAggSpy).not.toHaveBeenCalled();
  });
});
