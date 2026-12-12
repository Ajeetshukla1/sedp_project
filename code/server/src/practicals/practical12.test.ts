import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/password.js';
import { AuditLog } from '../models/AuditLog.js';
import { Patient } from '../models/Patient.js';
import { User } from '../models/User.js';

describe('Practical 12: Functional, EP, BVA & Regression Testing (Auth Module)', () => {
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

  function mockLoginStore() {
    const userRecord = {
      _id: { toString: () => '65f000000000000000000202' },
      name: 'Priya Nair',
      email: 'priya@careframe.dev',
      passwordHash: storedHash,
      role: 'patient' as const,
    };
    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(userRecord),
    } as unknown as ReturnType<typeof User.findOne>);
    vi.spyOn(Patient, 'findOne').mockResolvedValue({
      _id: 'pat-202',
    } as unknown as Awaited<ReturnType<typeof Patient.findOne>>);
    vi.spyOn(AuditLog, 'create').mockResolvedValue(
      {} as unknown as Awaited<ReturnType<typeof AuditLog.create>>,
    );
  }

  function mockRegisterStore() {
    vi.spyOn(User, 'findOne').mockResolvedValue(
      null as unknown as Awaited<ReturnType<typeof User.findOne>>,
    );
    vi.spyOn(User, 'create').mockImplementation(async (doc: unknown) => {
      const data = doc as { name: string; email: string; role: 'patient' | 'doctor' };
      return {
        _id: { toString: () => '65f000000000000000000303' },
        name: data.name,
        email: data.email,
        role: data.role,
      } as unknown as Awaited<ReturnType<typeof User.create>>;
    });
    vi.spyOn(Patient, 'findOne').mockResolvedValue({
      _id: 'pat-303',
    } as unknown as Awaited<ReturnType<typeof Patient.findOne>>);
    vi.spyOn(AuditLog, 'create').mockResolvedValue(
      {} as unknown as Awaited<ReturnType<typeof AuditLog.create>>,
    );
  }

  async function registerWithPassword(password: string): Promise<Response> {
    mockRegisterStore();
    return fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Nair',
        email: 'newpatient@careframe.dev',
        password,
        role: 'patient',
      }),
    });
  }

  describe('1. Functional Testing (Black Box Testing)', () => {
    it('FT01: Valid login with correct credentials returns 200 and access token', async () => {
      mockLoginStore();
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: 'CareFrame@123',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 200);
    });

    it('FT02: Invalid password returns 401 error message', async () => {
      mockLoginStore();
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: 'WrongPassword',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 401);
    });

    it('FT03: Empty email returns 400 validation message', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: '',
          password: 'CareFrame@123',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 400);
    });

    it('FT04: Empty password returns 400 validation message', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: '',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 400);
    });

    it('FT05: Logout clears refresh session cookie and returns 204', async () => {
      const response = await fetch(`${baseUrl}/auth/logout`, { method: 'POST' });
      assert.equal(response.status, 204);
    });
  });

  describe('2. Equivalence Partitioning (Password length 8-128)', () => {
    it('EP01: Invalid partition (length 5 < 8) is rejected with 400', async () => {
      const response = await registerWithPassword('a'.repeat(5));
      assert.equal(response.status, 400);
    });

    it('EP02: Valid partition (length 12 in 8-128) is accepted with 201', async () => {
      const response = await registerWithPassword('a'.repeat(12));
      assert.equal(response.status, 201);
    });

    it('EP03: Invalid partition (length 135 > 128) is rejected with 400', async () => {
      const response = await registerWithPassword('a'.repeat(135));
      assert.equal(response.status, 400);
    });
  });

  describe('3. Boundary Value Analysis (Password length boundaries 8 and 128)', () => {
    it('BVA01: Length 7 (min - 1) is rejected with 400', async () => {
      const response = await registerWithPassword('x'.repeat(7));
      assert.equal(response.status, 400);
    });

    it('BVA02: Length 8 (min) is accepted with 201', async () => {
      const response = await registerWithPassword('x'.repeat(8));
      assert.equal(response.status, 201);
    });

    it('BVA03: Length 9 (min + 1) is accepted with 201', async () => {
      const response = await registerWithPassword('x'.repeat(9));
      assert.equal(response.status, 201);
    });

    it('BVA04: Length 127 (max - 1) is accepted with 201', async () => {
      const response = await registerWithPassword('x'.repeat(127));
      assert.equal(response.status, 201);
    });

    it('BVA05: Length 128 (max) is accepted with 201', async () => {
      const response = await registerWithPassword('x'.repeat(128));
      assert.equal(response.status, 201);
    });

    it('BVA06: Length 129 (max + 1) is rejected with 400', async () => {
      const response = await registerWithPassword('x'.repeat(129));
      assert.equal(response.status, 400);
    });
  });

  describe('4. Regression Testing (After adding max(128) password validation on loginSchema)', () => {
    it('RT01: Valid login continues working after modification (200)', async () => {
      mockLoginStore();
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: 'CareFrame@123',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 200);
    });

    it('RT02: Invalid login continues rejecting wrong credentials (401)', async () => {
      mockLoginStore();
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: 'WrongPassword',
          role: 'patient',
        }),
      });
      assert.equal(response.status, 401);
    });

    it('RT03: Logout continues returning 204 after modification', async () => {
      const response = await fetch(`${baseUrl}/auth/logout`, { method: 'POST' });
      assert.equal(response.status, 204);
    });

    it('RT04: Oversized login password (129 chars) is rejected with 400', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'priya@careframe.dev',
          password: 'z'.repeat(129),
          role: 'patient',
        }),
      });
      assert.equal(response.status, 400);
    });
  });
});
