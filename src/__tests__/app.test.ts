const request = require('supertest');
const app = require('../app');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

describe('App', () => {
  let token: any;

  beforeAll(() => {
    token = jwt.sign({ user: 'test' }, JWT_SECRET);
  });

  it('should return 200 for /health', async () => {
    const res = await request(app).get('/health').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBe('OK');
  });

  it('should return pong for /ping', async () => {
    const res = await request(app).get('/ping').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBe('pong');
  });
});