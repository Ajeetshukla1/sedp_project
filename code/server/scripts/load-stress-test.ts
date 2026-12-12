import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { performance } from 'node:perf_hooks';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/lib/password.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { Patient } from '../src/models/Patient.js';
import { User } from '../src/models/User.js';

type RunStats = {
  testId: string;
  endpoint: string;
  concurrency: number;
  avgMs: number;
  maxMs: number;
  successCount: number;
  rateLimitedCount: number;
  errorCount: number;
  successPct: string;
  observation: string;
};

async function sendTimedRequest(url: string, init?: RequestInit): Promise<{ status: number; ms: number }> {
  const start = performance.now();
  try {
    const response = await fetch(url, init);
    await response.arrayBuffer();
    return { status: response.status, ms: performance.now() - start };
  } catch {
    return { status: 0, ms: performance.now() - start };
  }
}

async function runBatch(
  testId: string,
  url: string,
  concurrency: number,
  initFactory?: () => RequestInit,
  label = 'GET /api/health',
): Promise<RunStats> {
  const results = await Promise.all(
    Array.from({ length: concurrency }, () => sendTimedRequest(url, initFactory ? initFactory() : undefined)),
  );

  const totalMs = results.reduce((sum, item) => sum + item.ms, 0);
  const maxMs = Math.max(...results.map((item) => item.ms));
  const successCount = results.filter((item) => item.status >= 200 && item.status < 300).length;
  const rateLimitedCount = results.filter((item) => item.status === 429).length;
  const errorCount = results.length - successCount - rateLimitedCount;
  const successPct = `${((successCount / concurrency) * 100).toFixed(1)}%`;

  let observation = 'Normal';
  if (rateLimitedCount > 0) {
    observation = `Rate-limited (${rateLimitedCount} HTTP 429)`;
  } else if (errorCount > 0) {
    observation = `Degraded (${errorCount} failed)`;
  } else if (totalMs / concurrency > 1000) {
    observation = 'Slow response (high CPU load)';
  } else if (totalMs / concurrency > 250) {
    observation = 'Slightly slow';
  }

  return {
    testId,
    endpoint: label,
    concurrency,
    avgMs: Number((totalMs / concurrency).toFixed(1)),
    maxMs: Number(maxMs.toFixed(1)),
    successCount,
    rateLimitedCount,
    errorCount,
    successPct,
    observation,
  };
}

async function main(): Promise<void> {
  const externalBase = process.env.TARGET_BASE_URL;
  let server: Server | undefined;
  let baseUrl = externalBase ?? '';

  if (!externalBase) {
    const passwordHash = await hashPassword('CareFrame@123');
    const mockUser = {
      _id: { toString: () => '65f000000000000000000999' },
      name: 'Load Test Patient',
      email: 'load@careframe.dev',
      passwordHash,
      role: 'patient',
    };
    User.findOne = (() => ({
      select: async () => mockUser,
    })) as unknown as typeof User.findOne;
    Patient.findOne = (async () => ({ _id: 'pat-999' })) as unknown as typeof Patient.findOne;
    AuditLog.create = (async () => ({})) as unknown as typeof AuditLog.create;

    server = createApp().listen(0);
    const port = (server.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}/api`;
  }

  try {
    console.log(`\nTarget Base URL: ${baseUrl}\n`);

    const loadLevels = [
      { id: 'LT01', n: 1 },
      { id: 'LT02', n: 10 },
      { id: 'LT03', n: 25 },
      { id: 'LT04', n: 50 },
    ];

    const loadResults: RunStats[] = [];
    for (const level of loadLevels) {
      loadResults.push(await runBatch(level.id, `${baseUrl}/health`, level.n));
    }

    console.log('=== Practical 12: Load Testing (GET /api/health, 1-50 concurrent users) ===');
    console.table(
      loadResults.map((r) => ({
        'Test ID': r.testId,
        'Concurrent Users': r.concurrency,
        'Avg Response (ms)': r.avgMs,
        'Max Response (ms)': r.maxMs,
        'Success (%)': r.successPct,
        Observation: r.observation,
      })),
    );

    const stressLevels = [
      { id: 'ST01', n: 75 },
      { id: 'ST02', n: 100 },
      { id: 'ST03', n: 200 },
    ];

    const healthStressResults: RunStats[] = [];
    for (const level of stressLevels) {
      healthStressResults.push(await runBatch(level.id, `${baseUrl}/health`, level.n));
    }

    console.log('\n=== Practical 12: Stress Testing - API Baseline (GET /api/health, 75-200 concurrent users) ===');
    console.table(
      healthStressResults.map((r) => ({
        'Test ID': r.testId,
        'Concurrent Users': r.concurrency,
        'Avg Response (ms)': r.avgMs,
        'Max Response (ms)': r.maxMs,
        'Success (%)': r.successPct,
        Observation: r.observation,
      })),
    );

    const loginBody = JSON.stringify({
      email: 'load@careframe.dev',
      password: 'CareFrame@123',
      role: 'patient',
    });
    const loginStressResults: RunStats[] = [];
    for (const level of [
      { id: 'LT-AUTH-1', n: 10 },
      { id: 'ST-AUTH-1', n: 25 },
      { id: 'ST-AUTH-2', n: 75 },
    ]) {
      loginStressResults.push(
        await runBatch(
          level.id,
          `${baseUrl}/auth/login`,
          level.n,
          () => ({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: loginBody,
          }),
          'POST /api/auth/login',
        ),
      );
    }

    console.log('\n=== Practical 12: Login Endpoint Stress & Rate-Limit Verification (POST /api/auth/login) ===');
    console.table(
      loginStressResults.map((r) => ({
        'Test ID': r.testId,
        'Concurrent Users': r.concurrency,
        'Avg Response (ms)': r.avgMs,
        'HTTP 200': r.successCount,
        'HTTP 429 (Rate Limit)': r.rateLimitedCount,
        'Success (%)': r.successPct,
        Observation: r.observation,
      })),
    );
  } finally {
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
}

void main();
