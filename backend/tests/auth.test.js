import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { disconnectPrisma, getPrisma } from '../src/lib/prisma.js';

const databaseConfigured = Boolean(process.env.DATABASE_URL && process.env.JWT_SECRET?.length >= 32);
const authSuite = databaseConfigured ? describe : describe.skip;
const customerAgent = request.agent(app);
const partnerAgent = request.agent(app);
const emailPrefix = `step3-${randomUUID()}`;
const customerEmail = `${emailPrefix}-customer@example.com`;
const partnerEmail = `${emailPrefix}-partner@example.com`;
const duplicateEmail = `${emailPrefix}-duplicate@example.com`;
const testEmails = [customerEmail, partnerEmail, duplicateEmail];

authSuite('authentication and roles', () => {
  afterAll(async () => {
    await getPrisma().user.deleteMany({ where: { email: { in: testEmails } } });
    await disconnectPrisma();
  });

  it('registers customers and food partners with an HttpOnly session cookie', async () => {
    const customer = await customerAgent.post('/api/auth/register').send({
      name: 'Step Three Customer', email: customerEmail, password: 'Test-password-123!', role: 'CUSTOMER',
    });
    expect(customer.status).toBe(201);
    expect(customer.body.user).toMatchObject({ email: customerEmail, role: 'CUSTOMER' });
    expect(customer.body.user).not.toHaveProperty('passwordHash');
    const customerCookie = customer.headers['set-cookie']?.join('; ') ?? '';
    expect(customerCookie).toMatch(/HttpOnly/i);
    expect(customerCookie).toMatch(/SameSite=Lax/i);
    expect(customerCookie).toContain('foodview_token=');

    const partner = await partnerAgent.post('/api/auth/register').send({
      name: 'Step Three Partner', email: partnerEmail, password: 'Test-password-456!', role: 'FOOD_PARTNER',
    });
    expect(partner.status).toBe(201);
    expect(partner.body.user).toMatchObject({ email: partnerEmail, role: 'FOOD_PARTNER' });
    expect(partner.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email with a clear conflict response', async () => {
    const details = { name: 'Step Three Duplicate', email: duplicateEmail, password: 'Test-password-789!', role: 'CUSTOMER' };
    expect((await request(app).post('/api/auth/register').send(details)).status).toBe(201);
    const duplicate = await request(app).post('/api/auth/register').send(details);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toMatchObject({ code: 'EMAIL_IN_USE', message: expect.any(String) });
  });

  it('returns the same credentials error for an unknown email and a wrong password', async () => {
    const wrongPassword = await request(app).post('/api/auth/login').send({ email: customerEmail, password: 'incorrect-password' });
    const unknownEmail = await request(app).post('/api/auth/login').send({ email: `${emailPrefix}-missing@example.com`, password: 'incorrect-password' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' });
    expect(unknownEmail.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' });
  });

  it('restores the signed-in user on refresh and blocks unauthenticated requests', async () => {
    const login = await partnerAgent.post('/api/auth/login').send({
      email: partnerEmail,
      password: 'Test-password-456!',
    });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ email: partnerEmail, role: 'FOOD_PARTNER' });
    expect(login.body.user).not.toHaveProperty('passwordHash');

    const restored = await customerAgent.get('/api/auth/me');
    expect(restored.status).toBe(200);
    expect(restored.body.user).toMatchObject({ email: customerEmail, role: 'CUSTOMER' });

    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('blocks a customer from the partner API and clears the cookie on logout', async () => {
    const forbidden = await customerAgent.get('/api/partner/overview');
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const partnerOnCustomerApi = await partnerAgent.get('/api/cart');
    expect(partnerOnCustomerApi.status).toBe(403);
    expect(partnerOnCustomerApi.body.error.code).toBe('FORBIDDEN');

    const logout = await customerAgent.post('/api/auth/logout');
    expect(logout.status).toBe(204);
    expect(logout.headers['set-cookie']?.join('; ')).toMatch(/foodview_token=;/);
    expect((await customerAgent.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects a state-changing request from an untrusted origin', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://attacker.example');
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('rate limits repeated failed login attempts', async () => {
    const responses = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      responses.push(await request(app).post('/api/auth/login').send({
        email: `${emailPrefix}-locked@example.com`, password: 'incorrect-password',
      }));
    }
    const firstLimitedAttempt = responses.findIndex((response) => response.status === 429);
    expect(firstLimitedAttempt).toBeGreaterThanOrEqual(0);
    expect(responses.slice(0, firstLimitedAttempt).every((response) => response.status === 401)).toBe(true);
    expect(responses.slice(firstLimitedAttempt).every((response) => response.status === 429)).toBe(true);
    expect(responses[firstLimitedAttempt].body.error).toMatchObject({ code: 'RATE_LIMITED', requestId: expect.any(String) });
  });
}, 30_000);
