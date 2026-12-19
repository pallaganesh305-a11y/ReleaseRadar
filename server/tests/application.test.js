const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Environment = require('../src/models/Environment');

async function createAuthToken(role = 'Developer', email = 'user@example.com') {
  const user = await User.create({
    name: `${role} User`,
    email,
    password: 'Password123!',
    role,
  });

  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123!',
  });

  return { token: loginRes.body.data.token, user };
}

describe('Application Management API', () => {
  test('creates, lists, views, updates, and safely deletes an application', async () => {
    const { token: adminToken } = await createAuthToken('Admin', 'admin@example.com');
    const { token: devToken } = await createAuthToken('Developer', 'dev@example.com');

    // Create application as Developer
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        name: 'Payments Core',
        description: 'Handles card authorizations and ledger settlements',
        repositoryUrl: 'https://github.com/org/payments-core',
        techStack: ['Node.js', 'MongoDB'],
      });

    expect(createRes.status).toBe(201);
    const appId = createRes.body.data.application._id;

    // Verify 3 environments initialized automatically
    const envs = await Environment.find({ application: appId });
    expect(envs).toHaveLength(3);

    // List applications with search
    const listRes = await request(app)
      .get('/api/applications?search=Payments')
      .set('Authorization', `Bearer ${devToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.applications).toHaveLength(1);

    // Get details
    const detailRes = await request(app)
      .get(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.application.environments).toHaveLength(3);

    // Update application
    const updateRes = await request(app)
      .patch(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ description: 'Updated settlement engine description' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.application.description).toBe(
      'Updated settlement engine description'
    );

    // Developer cannot delete application (RBAC)
    const devDeleteRes = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(devDeleteRes.status).toBe(403);

    // Admin can delete unlinked application
    const adminDeleteRes = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDeleteRes.status).toBe(200);
  });

  test('prevents deleting application with linked deployments', async () => {
    const { token: adminToken } = await createAuthToken('Admin', 'admin2@example.com');

    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Auth Service',
        description: 'Identity and token issuer service',
        repositoryUrl: 'https://github.com/org/auth-service',
        techStack: ['Node.js', 'JWT'],
      });
    const appId = appRes.body.data.application._id;

    await request(app)
      .post('/api/deployments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        application: appId,
        environment: 'Staging',
        version: 'v1.0.0',
        commitId: 'abc1234',
        description: 'Initial staging rollout',
      });

    const delRes = await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(409);
  });
});
