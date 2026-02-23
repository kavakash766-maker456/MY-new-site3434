import request from 'supertest';
import app from '../src/index';
import prisma from '../src/lib/prisma';

describe('Auth', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a user', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'test1@taskearn.test', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('access');
  });
});
