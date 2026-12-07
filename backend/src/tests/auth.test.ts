import request from 'supertest';
import { app } from '../index';

describe('Auth Endpoints', () => {
  it('should reject login request with missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('should reject login with invalid password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      identifier: 'admin',
      password: 'wrongpassword',
    });
    expect([400, 401, 404, 500]).toContain(res.status);
  });

  it('should reject unauthenticated request to protected profile endpoint', async () => {
    const res = await request(app).get('/api/auth/profile');
    expect(res.status).toBe(401);
  });
});
