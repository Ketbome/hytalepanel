import { jest } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import config from '../src/config/index.js';
import authRoutes from '../src/routes/auth.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/auth', authRoutes);

const dataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hytale-auth-'));
config.data.path = dataPath;
afterAll(() => fs.rmSync(dataPath, { recursive: true, force: true }));

const login = async (): Promise<string> => {
  const res = await request(app).post('/auth/login').send({ username: 'admin', password: 'admin' });
  return res.body.token;
};
const status = async (header: string, value: string): Promise<number> =>
  (await request(app).get('/auth/status').set(header, value)).status;

describe('Auth Routes', () => {
  describe('POST /auth/login', () => {
    test('rejects missing or invalid credentials', async () => {
      let res = await request(app).post('/auth/login').send({});
      expect(res.status).toBe(400);

      res = await request(app).post('/auth/login').send({ username: 'wrong', password: 'wrong' });
      expect(res.status).toBe(401);
    });

    test('returns token with valid credentials', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });
  });

  describe('POST /auth/logout', () => {
    test('clears cookie and returns success', async () => {
      const res = await request(app).post('/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test.each([
      ['Cookie', 'token='],
      ['Authorization', 'Bearer ']
    ])('revokes the token sent in %s and keeps other sessions', async (header, prefix) => {
      const token = await login();
      const other = await login();
      expect(await status(header, prefix + token)).toBe(200);

      await request(app).post('/auth/logout').set(header, prefix + token);

      expect(await status('Cookie', `token=${token}`)).toBe(401);
      expect(await status('Authorization', `Bearer ${token}`)).toBe(401);
      expect(await status(header, prefix + other)).toBe(200);
    });

    test('keeps the token revoked after a restart', async () => {
      const token = await login();
      await request(app).post('/auth/logout').set('Cookie', `token=${token}`);

      const secret = config.auth.jwtSecret;
      jest.resetModules();
      const fresh = (await import('../src/config/index.js')).default;
      fresh.data.path = dataPath;
      fresh.auth.jwtSecret = secret;
      const { generateToken, verifyToken } = await import('../src/middleware/auth.js');

      expect(verifyToken(token)).toBeNull();
      expect(verifyToken(generateToken('admin'))).not.toBeNull();
    });
  });

  describe('GET /auth/status', () => {
    test('returns 401 without token, 200 with valid token', async () => {
      let res = await request(app).get('/auth/status');
      expect(res.status).toBe(401);

      const loginRes = await request(app)
        .post('/auth/login')
        .send({ username: 'admin', password: 'admin' });

      res = await request(app)
        .get('/auth/status')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(true);
    });
  });

  describe('GET /auth/check-defaults', () => {
    test('detects default credentials', async () => {
      const res = await request(app).get('/auth/check-defaults');
      expect(res.status).toBe(200);
      expect(res.body.usingDefaults).toBe(true);
    });
  });
});
