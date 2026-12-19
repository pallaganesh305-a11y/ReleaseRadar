const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const AuditLog = require('../src/models/AuditLog');

describe('Authentication & Authorization API', () => {
  test('registers a new developer and never returns password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'Password123!',
      jobTitle: 'Backend Developer',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alex@example.com');
    expect(res.body.data.user.role).toBe('Developer');
    expect(res.body.data.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alex@example.com' }).select('+password');
    expect(dbUser.password).not.toBe('Password123!');
  });

  test('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alex Duplicate',
      email: 'alex@example.com',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
  });

  test('logs in with valid credentials and creates audit log', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sam Patel',
      email: 'sam@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();

    const loginLog = await AuditLog.findOne({ action: 'USER_LOGIN' });
    expect(loginLog).toBeTruthy();
  });

  test('rejects invalid login credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Sam Patel',
      email: 'sam@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'sam@example.com',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('blocks unauthorized access to protected routes', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);

    const profileRes = await request(app).get('/api/auth/profile');
    expect(profileRes.status).toBe(401);
  });

  test('handles invalid registration input with 400 status', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  test('allows authenticated user to update profile and change password', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'Password123!',
      jobTitle: 'DevOps Intern',
    });
    const token = regRes.body.data.token;

    const profileUpdate = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Priya K. Nair', jobTitle: 'Platform Engineer' });
    expect(profileUpdate.status).toBe(200);
    expect(profileUpdate.body.data.user.name).toBe('Priya K. Nair');
    expect(profileUpdate.body.data.user.jobTitle).toBe('Platform Engineer');

    const pwChange = await request(app)
      .patch('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123!',
        newPassword: 'NewPassword456!',
      });
    expect(pwChange.status).toBe(200);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'NewPassword456!',
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.token).toBeTruthy();
  });
});
