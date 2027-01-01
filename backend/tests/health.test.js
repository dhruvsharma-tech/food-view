import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { errorHandler } from '../src/middleware/errors.js';
import { validate } from '../src/middleware/validate.js';

const validationApp = express();
validationApp.use(express.json());
validationApp.use((req, _res, next) => { req.id = 'validation-test'; next(); });
validationApp.post('/check', validate(z.object({ email: z.string().email() })), (req, res) => res.json(req.body));
validationApp.use(errorHandler);

describe('HTTP foundation', () => {
  it('reports API health without requiring a database connection', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ ok: true, service: 'foodview-api' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('returns the shared error shape for unknown routes', async () => {
    const response = await request(app).get('/api/not-a-route');
    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: 'NOT_FOUND' });
    expect(response.body.error.requestId).toBeTruthy();
  });

  it('rejects state-changing requests from another origin', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://not-foodview.example');
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('keeps validation failures on the shared error shape', async () => {
    const response = await request(validationApp).post('/check').send({ email: 'bad' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(expect.any(Array));
  });
});
