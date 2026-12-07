import request from 'supertest';
import { app } from '../index';

describe('Books API Endpoints', () => {
  it('should reject unauthenticated request to add book', async () => {
    const res = await request(app).post('/api/books').send({
      title: 'Test Book',
      author: 'Test Author',
    });
    expect(res.status).toBe(401);
  });

  it('should validate search route query safely', async () => {
    const res = await request(app).get('/api/search?q=a');
    expect([200, 401]).toContain(res.status);
  });
});
