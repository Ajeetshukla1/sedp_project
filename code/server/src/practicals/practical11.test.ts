import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import type { Request, Response } from 'express';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { createAccessToken, verifyAccessToken } from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { AuditLog } from '../models/AuditLog.js';
import { Patient } from '../models/Patient.js';
import { User } from '../models/User.js';
import { login } from '../services/auth.service.js';
import { loginSchema, registerSchema } from '../validators/auth.validators.js';

describe('Practical 11: Authentication & Login Module', () => {
  describe('1. Unit Testing (Individual Functions)', () => {
    it('UT01: loginSchema.safeParse() accepts valid email, password, and role', () => {
      const result = loginSchema.safeParse({
        email: 'patient@careframe.dev',
        password: 'CareFrame@123',
        role: 'patient',
      });
      assert.equal(result.success, true);
    });

    it('UT02: loginSchema.safeParse() rejects empty email input', () => {
      const result = loginSchema.safeParse({
        email: '',
        password: 'CareFrame@123',
        role: 'patient',
      });
      assert.equal(result.success, false);
    });

    it('UT03: registerSchema.safeParse() rejects short password ("abc")', () => {
      const result = registerSchema.safeParse({
        name: 'Aarav Sharma',
        email: 'aarav@careframe.dev',
        password: 'abc',
        role: 'patient',
      });
      assert.equal(result.success, false);
    });

    it('UT04: registerSchema.safeParse() accepts strong password ("CareFrame@123")', () => {
      const result = registerSchema.safeParse({
        name: 'Aarav Sharma',
        email: 'aarav@careframe.dev',
        password: 'CareFrame@123',
        role: 'patient',
      });
      assert.equal(result.success, true);
    });

    it('UT05: verifyPassword() returns false for wrong password and true for matching password', async () => {
      const passwordHash = await hashPassword('CareFrame@123');
      const invalidCheck = await verifyPassword('WrongPass@999', passwordHash);
      const validCheck = await verifyPassword('CareFrame@123', passwordHash);
      assert.equal(invalidCheck, false);
      assert.equal(validCheck, true);
    });

    it('UT06: createAccessToken() and verifyAccessToken() preserve user sub and role', () => {
      const token = createAccessToken('65f000000000000000000001', 'doctor');
      const payload = verifyAccessToken(token);
      assert.equal(payload.sub, '65f000000000000000000001');
      assert.equal(payload.role, 'doctor');
    });
  });

  describe('2. Integration Testing (Controller + Service + Middleware + JWT)', () => {
    let server: Server;
    let baseUrl: string;
    let storedHash: string;

    beforeAll(async () => {
      storedHash = await hashPassword('CareFrame@123');
      server = createApp().listen(0);
      const address = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${address.port}/api`;
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    afterAll(async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    });

    function mockUserRecord(role: 'patient' | 'doctor' = 'patient') {
      const userRecord = {
        _id: { toString: () => '65f000000000000000000101' },
        name: 'Aarav Sharma',
        email: 'aarav@careframe.dev',
        passwordHash: storedHash,
        role,
      };
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(userRecord),
      } as unknown as ReturnType<typeof User.findOne>);
      vi.spyOn(User, 'findById').mockResolvedValue(
        userRecord as unknown as Awaited<ReturnType<typeof User.findById>>,
      );
      vi.spyOn(Patient, 'findOne').mockResolvedValue({
        _id: 'pat-1',
      } as unknown as Awaited<ReturnType<typeof Patient.findOne>>);
      vi.spyOn(AuditLog, 'create').mockResolvedValue(
        {} as unknown as Awaited<ReturnType<typeof AuditLog.create>>,
      );
      return userRecord;
    }

    it('IT01: Login controller + Auth service + User store authenticates valid credentials', async () => {
      mockUserRecord('patient');
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav@careframe.dev',
          password: 'CareFrame@123',
          role: 'patient',
        }),
      });
      const body = (await response.json()) as {
        user: { id: string; email: string; role: string };
        accessToken: string;
      };

      assert.equal(response.status, 200);
      assert.equal(body.user.email, 'aarav@careframe.dev');
      assert.equal(body.user.role, 'patient');
      assert.ok(body.accessToken);
      assert.ok(response.headers.getSetCookie()[0]?.startsWith('refreshToken='));
    });

    it('IT02: Login controller + Auth service rejects incorrect password with 401', async () => {
      mockUserRecord('patient');
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav@careframe.dev',
          password: 'WrongPassword!',
          role: 'patient',
        }),
      });
      const body = (await response.json()) as { message: string };

      assert.equal(response.status, 401);
      assert.equal(body.message, 'Invalid credentials or session');
    });

    it('IT03: Login token + requireAuth middleware + /auth/me endpoint returns current user profile', async () => {
      mockUserRecord('patient');
      const loginResponse = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav@careframe.dev',
          password: 'CareFrame@123',
          role: 'patient',
        }),
      });
      const { accessToken } = (await loginResponse.json()) as { accessToken: string };

      const meResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const meBody = (await meResponse.json()) as { user: { email: string; role: string } };

      assert.equal(meResponse.status, 200);
      assert.equal(meBody.user.email, 'aarav@careframe.dev');
      assert.equal(meBody.user.role, 'patient');
    });

    it('IT04: Login + role validation rejects mismatched role access', async () => {
      mockUserRecord('patient');
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav@careframe.dev',
          password: 'CareFrame@123',
          role: 'doctor',
        }),
      });

      assert.equal(response.status, 401);
    });
  });

  describe('3. White Box Testing (Branch & Condition Coverage)', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    function createMockResponse() {
      const json = vi.fn<(body: unknown) => void>();
      const status = vi.fn<(code: number) => { json: typeof json }>(() => ({ json }));
      return {
        response: { status } as unknown as Response,
        status,
        json,
      };
    }

    it('WB01: requireAuth() Branch 1 (if !header?.startsWith("Bearer ")) returns 401', () => {
      const request = { headers: {} } as Request;
      const { response, status, json } = createMockResponse();
      const next = vi.fn();

      requireAuth(request, response, next);

      assert.equal(status.mock.calls[0]?.[0], 401);
      assert.deepEqual(json.mock.calls[0]?.[0], { message: 'Authentication required' });
      assert.equal(next.mock.calls.length, 0);
    });

    it('WB02: requireAuth() Branch 2 (try verifyAccessToken) sets request.auth and calls next()', () => {
      const token = createAccessToken('65f000000000000000000101', 'patient');
      const request = { headers: { authorization: `Bearer ${token}` } } as Request;
      const { response } = createMockResponse();
      const next = vi.fn();

      requireAuth(request, response, next);

      assert.equal(next.mock.calls.length, 1);
      assert.deepEqual((request as AuthenticatedRequest).auth, {
        userId: '65f000000000000000000101',
        role: 'patient',
      });
    });

    it('WB03: requireAuth() Branch 3 (catch invalid token) returns 401', () => {
      const request = { headers: { authorization: 'Bearer invalid.jwt.token' } } as Request;
      const { response, status, json } = createMockResponse();
      const next = vi.fn();

      requireAuth(request, response, next);

      assert.equal(status.mock.calls[0]?.[0], 401);
      assert.deepEqual(json.mock.calls[0]?.[0], { message: 'Invalid or expired access token' });
      assert.equal(next.mock.calls.length, 0);
    });

    it('WB04: login() Branch 1 (!user || !verifyPassword) throws INVALID_CREDENTIALS', async () => {
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue(null),
      } as unknown as ReturnType<typeof User.findOne>);

      await assert.rejects(
        () => login({ email: 'missing@careframe.dev', password: 'CareFrame@123', role: 'patient' }),
        { message: 'INVALID_CREDENTIALS' },
      );
    });

    it('WB05: login() Branch 2 (user.role !== input.role) throws INVALID_CREDENTIALS', async () => {
      const passwordHash = await hashPassword('CareFrame@123');
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: { toString: () => '65f000000000000000000101' },
          name: 'Aarav Sharma',
          email: 'aarav@careframe.dev',
          passwordHash,
          role: 'patient',
        }),
      } as unknown as ReturnType<typeof User.findOne>);

      await assert.rejects(
        () => login({ email: 'aarav@careframe.dev', password: 'CareFrame@123', role: 'doctor' }),
        { message: 'INVALID_CREDENTIALS' },
      );
    });

    it('WB06: login() Branch 3 (valid credentials + matching role) returns AuthResult', async () => {
      const passwordHash = await hashPassword('CareFrame@123');
      vi.spyOn(User, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: { toString: () => '65f000000000000000000101' },
          name: 'Aarav Sharma',
          email: 'aarav@careframe.dev',
          passwordHash,
          role: 'patient',
        }),
      } as unknown as ReturnType<typeof User.findOne>);
      vi.spyOn(Patient, 'findOne').mockResolvedValue({
        _id: 'pat-1',
      } as unknown as Awaited<ReturnType<typeof Patient.findOne>>);

      const result = await login({
        email: 'aarav@careframe.dev',
        password: 'CareFrame@123',
        role: 'patient',
      });

      assert.equal(result.user.email, 'aarav@careframe.dev');
      assert.ok(result.accessToken);
      assert.ok(result.refreshToken);
    });
  });
});
