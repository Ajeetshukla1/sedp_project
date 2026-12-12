| Practical | Title | Deliverable |
| --- | --- | --- |
| 11 | Unit & Integration Testing | Test Case Document |
| 12 | Functional & Performance Testing | Testing Report |
| 13 | Agile Workflow & Project Management | Agile Sprint Board |

---

# Practical 11: Unit & Integration Testing

**Aim:** To perform unit testing, integration testing and basic white box testing on the selected project module.

**1. Project name:** CareFrame – Digital Health Record Management System

**2. Module name:** Authentication & Login Module

**3. Module description:** This module authenticates patients and doctors based on their email, password, and role. It validates input payloads using Zod schemas (`auth.validators.ts`), hashes and verifies passwords with bcrypt (`password.ts`), generates and verifies JWT access tokens (`jwt.ts`), enforces route authentication (`auth.middleware.ts`), and manages login/session workflows (`auth.service.ts`, `auth.controller.ts`).

**4. Source code:**

*Input Validation (`code/server/src/validators/auth.validators.ts`):*
```ts
import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email(),
  password: z.string().min(8).max(128),
  role: z.enum(['patient', 'doctor']),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
  role: z.enum(['patient', 'doctor']),
});
```

*Password Utilities (`code/server/src/lib/password.ts`):*
```ts
import bcrypt from 'bcrypt';

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
```

*JWT Token Utilities (`code/server/src/lib/jwt.ts`):*
```ts
export function createAccessToken(userId: string, role: UserRole): string {
  return createToken(userId, role, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_EXPIRES_IN);
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthTokenPayload;
}
```

*Login Service (`code/server/src/services/auth.service.ts`):*
```ts
export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await verifyPassword(input.password, user.passwordHash)))
    throw new Error('INVALID_CREDENTIALS');
  if (input.role && user.role !== input.role) throw new Error('INVALID_CREDENTIALS');
  await ensurePatientRecord(user as UserDocument);
  return createAuthResult(user as UserDocument);
}
```

*Auth Middleware (`code/server/src/middleware/auth.middleware.ts`):*
```ts
export function requireAuth(request: Request, response: Response, next: NextFunction): void {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    response.status(401).json({ message: 'Authentication required' });
    return;
  }
  try {
    const payload = verifyAccessToken(header.slice(7));
    (request as AuthenticatedRequest).auth = { userId: payload.sub, role: payload.role };
    next();
  } catch {
    response.status(401).json({ message: 'Invalid or expired access token' });
  }
}
```

**5. Unit testing**

Test individual functions independently (`code/server/src/practicals/practical11.test.ts`).

| Test ID | Function | Input | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- | --- |
| UT01 | `loginSchema.safeParse()` | `{ email: "patient@careframe.dev", password: "CareFrame@123", role: "patient" }` | Valid (`success: true`) | Valid (`success: true`) | Pass |
| UT02 | `loginSchema.safeParse()` | `{ email: "", password: "CareFrame@123", role: "patient" }` | Invalid (`success: false`) | Invalid (`success: false`) | Pass |
| UT03 | `registerSchema.safeParse()` | `password: "abc"` | Invalid (`success: false`) | Invalid (`success: false`) | Pass |
| UT04 | `registerSchema.safeParse()` | `password: "CareFrame@123"` | Valid (`success: true`) | Valid (`success: true`) | Pass |
| UT05 | `verifyPassword()` | Incorrect password (`"WrongPass@999"`) and correct password (`"CareFrame@123"`) | `false` then `true` | `false` then `true` | Pass |
| UT06 | `createAccessToken()` + `verifyAccessToken()` | `userId: "65f000000000000000000001"`, `role: "doctor"` | Valid payload (`sub` & `role` match) | Valid payload (`sub` & `role` match) | Pass |

**6. Integration testing**

Test whether connected functions or components work together correctly.

| Test ID | Components tested | Test scenario | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- | --- |
| IT01 | Login Controller + Auth Service + User Store + JWT | Valid credentials (`POST /api/auth/login`) | Authentication successful (HTTP 200 & token) | Authentication successful (HTTP 200 & token) | Pass |
| IT02 | Login Controller + Auth Service + `verifyPassword()` | Incorrect password (`POST /api/auth/login`) | Access denied (HTTP 401) | Access denied (HTTP 401) | Pass |
| IT03 | Login Token + `requireAuth` Middleware + `/api/auth/me` | Successful login followed by `/api/auth/me` request | Profile data returned (HTTP 200) | Profile data returned (HTTP 200) | Pass |
| IT04 | Login Controller + Role Validation | Patient user logs in with `role: "doctor"` | Access denied (HTTP 401) | Access denied (HTTP 401) | Pass |

**7. White box testing**

Selected conditional statements from `code/server/src/middleware/auth.middleware.ts` and `code/server/src/services/auth.service.ts`:

```ts
if (!header?.startsWith('Bearer ')) {
  response.status(401).json({ message: 'Authentication required' });
  return;
}
try {
  const payload = verifyAccessToken(header.slice(7));
  (request as AuthenticatedRequest).auth = { userId: payload.sub, role: payload.role };
  next();
} catch {
  response.status(401).json({ message: 'Invalid or expired access token' });
}
```

```ts
if (!user || !(await verifyPassword(input.password, user.passwordHash)))
  throw new Error('INVALID_CREDENTIALS');
if (input.role && user.role !== input.role)
  throw new Error('INVALID_CREDENTIALS');
await ensurePatientRecord(user as UserDocument);
return createAuthResult(user as UserDocument);
```

| Test ID | Branch tested | Input condition | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- | --- |
| WB01 | `requireAuth()` `if` | Missing `Authorization` header | HTTP 401 `"Authentication required"`, `next()` not called | HTTP 401 `"Authentication required"`, `next()` not called | Pass |
| WB02 | `requireAuth()` `try` | Valid `Bearer <JWT>` token | Sets `request.auth` and calls `next()` | `request.auth` set and `next()` called once | Pass |
| WB03 | `requireAuth()` `catch` | Invalid token (`Bearer invalid.jwt.token`) | HTTP 401 `"Invalid or expired access token"`, `next()` not called | HTTP 401 `"Invalid or expired access token"`, `next()` not called | Pass |
| WB04 | `login()` `if` (Branch 1) | Non-existent email (`missing@careframe.dev`) | Throws `INVALID_CREDENTIALS` | Throws `INVALID_CREDENTIALS` | Pass |
| WB05 | `login()` `if` (Branch 2) | Patient account with `role: "doctor"` | Throws `INVALID_CREDENTIALS` | Throws `INVALID_CREDENTIALS` | Pass |
| WB06 | `login()` Valid path (Branch 3) | Valid credentials and matching role | Returns `AuthResult` (`user`, `accessToken`, `refreshToken`) | Returns `AuthResult` (`user`, `accessToken`, `refreshToken`) | Pass |

**8. Screenshots:**

*(Run the command below in Git Bash inside `code/server` and attach the screenshot of the terminal output showing `16 passed (16)`.)*

```bash
cd ~/Desktop/sedp_project/code/server
npx vitest run src/practicals/practical11.test.ts --reporter=verbose
```

**9. Result:** Unit testing, integration testing and white box testing were performed on the Authentication & Login Module of CareFrame, and the results were documented (all 16 test cases passed).

---

# Practical 12: Functional & Performance Testing

**Aim:** To perform functional testing, black box testing, load testing, stress testing and regression testing on the existing project module.

**1. Project name:** CareFrame – Digital Health Record Management System

**2. Module name:** Authentication & Login Module

**3. Module description:** This module handles user registration, role-based login (`patient` / `doctor`), session logout, and API health monitoring via REST endpoints (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/health`). It validates inputs with Zod (`8–128` character password rule on registration and `1–128` characters on login), verifies credentials with bcrypt, and protects auth routes with Express rate limiting (`limit: 20` requests per 15 minutes).

**4. Functional testing (Black Box Testing)**

Executed via `code/server/src/practicals/practical12.test.ts` without inspecting internal logic.

| Test ID | Test scenario | Input | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- | --- |
| FT01 | Valid login | Correct email, password & role (`patient`) | Authenticated (HTTP 200 & access token) | Authenticated (HTTP 200 & access token) | Pass |
| FT02 | Invalid password | Valid email & wrong password | Error message (HTTP 401) | Error message (HTTP 401) | Pass |
| FT03 | Empty email | Blank email (`""`), valid password | Validation message (HTTP 400) | Validation message (HTTP 400) | Pass |
| FT04 | Empty password | Valid email, blank password (`""`) | Validation message (HTTP 400) | Validation message (HTTP 400) | Pass |
| FT05 | Logout | `POST /api/auth/logout` | Session cleared (HTTP 204) | Session cleared (HTTP 204) | Pass |

**5. Equivalence Partitioning**

Based on `registerSchema` in `code/server/src/validators/auth.validators.ts`, the acceptable password length in CareFrame is **8–128 characters**.

| Test ID | Partition | Input length | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- |
| EP01 | Invalid partition (< 8) | 5 | Rejected | Rejected (HTTP 400) | Pass |
| EP02 | Valid partition (8–128) | 12 | Accepted | Accepted (HTTP 201) | Pass |
| EP03 | Invalid partition (> 128) | 135 | Rejected | Rejected (HTTP 400) | Pass |

**6. Boundary Value Analysis**

Boundaries selected according to CareFrame's password rule (`min = 8`, `max = 128`):

| Test ID | Password length | Expected output | Actual output | Status |
| --- | --- | --- | --- | --- |
| BVA01 | 7 | Rejected | Rejected (HTTP 400) | Pass |
| BVA02 | 8 | Accepted | Accepted (HTTP 201) | Pass |
| BVA03 | 9 | Accepted | Accepted (HTTP 201) | Pass |
| BVA04 | 127 | Accepted | Accepted (HTTP 201) | Pass |
| BVA05 | 128 | Accepted | Accepted (HTTP 201) | Pass |
| BVA06 | 129 | Rejected | Rejected (HTTP 400) | Pass |

**7. Load testing**

Executed locally using `code/server/scripts/load-stress-test.ts` on CareFrame's Express server up to an expected workload of 50 concurrent users:

| Test ID | Concurrent users | Average response time | Successful requests (%) | Observation |
| --- | --- | --- | --- | --- |
| LT01 | 1 (`GET /api/health`) | 29.3 ms (0.029 sec) | 100.0% | Normal |
| LT02 | 10 (`GET /api/health`) | 13.7 ms (0.014 sec) | 100.0% | Normal |
| LT03 | 25 (`GET /api/health`) | 19.9 ms (0.020 sec) | 100.0% | Normal |
| LT04 | 50 (`GET /api/health`) | 42.7 ms (0.043 sec) | 100.0% | Normal |
| LT-AUTH-1 | 10 (`POST /api/auth/login`) | 423.6 ms (0.424 sec) | 100.0% | Slightly slow (bcrypt hashing cost) |

**8. Stress testing**

Workload increased beyond expected capacity (75–200 concurrent requests on `/api/health`, and 25–75 burst requests on rate-limited `/api/auth/login` where `limit = 20`):

| Test ID | Concurrent users | Average response time | Observation |
| --- | --- | --- | --- |
| ST01 | 75 (`GET /api/health`) | 35.1 ms (0.035 sec) | Working (100.0% successful) |
| ST02 | 100 (`GET /api/health`) | 37.1 ms (0.037 sec) | Working (100.0% successful) |
| ST03 | 200 (`GET /api/health`) | 73.2 ms (0.073 sec) | Working (100.0% successful, max 85.9 ms) |
| ST-AUTH-1 | 25 (`POST /api/auth/login`) | 165.1 ms (0.165 sec) | Rate-limited (10 HTTP 200, 15 HTTP 429; 40.0% success) |
| ST-AUTH-2 | 75 (`POST /api/auth/login`) | 45.4 ms (0.045 sec) | Rate-limited (0 HTTP 200, 75 HTTP 429; protection active) |

**9. Regression testing**

**Modification made:** Added maximum password length validation (`.max(128)`) to `loginSchema` in `code/server/src/validators/auth.validators.ts`.

| Test ID | Existing functionality | Before modification | After modification | Status |
| --- | --- | --- | --- | --- |
| RT01 | Valid login | Working (HTTP 200) | Working (HTTP 200) | Pass |
| RT02 | Invalid login | Working (HTTP 401) | Working (HTTP 401) | Pass |
| RT03 | Logout | Working (HTTP 204) | Working (HTTP 204) | Pass |
| RT04 | Oversized password (>128 chars) | Accepted by schema | Rejected (HTTP 400) | Pass |

**10. Screenshots:**

*(Run both commands below in Git Bash inside `code/server` and attach screenshots of the terminal outputs, plus an optional screenshot of CareFrame's Login page at `http://localhost:5173/login`.)*

```bash
cd ~/Desktop/sedp_project/code/server
npx vitest run src/practicals/practical12.test.ts --reporter=verbose
npx tsx scripts/load-stress-test.ts
```

**11. Result:** Functional and performance testing were performed on CareFrame's Authentication & Login Module, and the behaviour of the module under valid/invalid inputs, boundary conditions, concurrent load, stress rate-limiting, and post-modification regression was analyzed and documented.

---

# Practical 13: Agile Workflow & Project Management

**Aim:** To demonstrate Agile project management using product backlog, sprint planning and Scrum Board for the existing software project.

**Tools:** Trello / GitHub Projects / Visual Scrum Board (`document/Practical_13_Scrum_Board.html`)

**1. Project name:** CareFrame – Digital Health Record Management System

**2. Team details**

| Team member | Role | Responsibility |
| --- | --- | --- |
| Abhishek Kumar Singh | Product Owner | Requirements definition and backlog prioritization |
| Abhist Singh | Scrum Master | Sprint coordination and blocker removal |
| Ajeet Shukla | Developer | Module development (backend API, auth & security) |
| Akshat Agarwal | Developer | Testing, frontend UI and documentation |

**3. Product backlog**

| Backlog ID | User story | Priority | Story points |
| --- | --- | --- | --- |
| PB01 | As a patient or doctor, I want to register and log in with my role so that I can access my CareFrame account. | High | 3 |
| PB02 | As a doctor, I want to view and manage authorized patient profiles so that I can review clinical records. | High | 5 |
| PB03 | As a patient or doctor, I want to upload medical reports (PDF/PNG/JPEG) so that documents are stored centrally. | High | 5 |
| PB04 | As a doctor, I want uploaded reports to be parsed via PDF/OCR into structured observations. | Medium | 8 |
| PB05 | As a doctor, I want to view a chronological patient timeline with trends and conflict alerts. | High | 5 |
| PB06 | As a doctor, I want to generate an evidence-cited AI clinical summary to review patient history faster. | Medium | 8 |
| PB07 | As a user, I want to log out securely and rotate refresh tokens so that my session remains protected. | Medium | 2 |
| PB08 | As an admin, I want rate limiting and audit logs on sensitive routes so that security compliance is maintained. | Medium | 3 |

**4. Sprint planning**

| Sprint | Duration | Sprint goal | Selected backlog items |
| --- | --- | --- | --- |
| Sprint 1 | 1 week | User authentication, role-based access & security hardening | PB01, PB02, PB07, PB08 |
| Sprint 2 | 1 week | Report upload, OCR extraction, timeline intelligence & AI summary | PB03, PB04, PB05, PB06 |

**5. Sprint backlog**

| Task ID | Task description | Assigned to | Status |
| --- | --- | --- | --- |
| T01 | Review `auth.validators.ts`, `auth.service.ts`, and `auth.middleware.ts` | Abhishek Kumar Singh | Done |
| T02 | Perform unit, integration, and white-box testing (`practical11.test.ts`) | Ajeet Shukla | Done |
| T03 | Add `.max(128)` login password length validation & run regression tests | Akshat Agarwal | Done |
| T04 | Run functional, EP/BVA, and load/stress tests (`load-stress-test.ts`) | Abhist Singh | In Progress |
| T05 | Finalize Practical 11–13 documentation & attach Scrum Board screenshots | Akshat Agarwal | To Do |

**6. Scrum Board**

| To Do | In Progress | Done |
| --- | --- | --- |
| **T05:** Finalize Practical 11–13 documentation & attach Scrum Board screenshots *(Akshat Agarwal)* | **T04:** Run functional, EP/BVA, and load/stress tests *(Abhist Singh)* | **T01:** Review auth module source code *(Abhishek Kumar Singh)* |
| **PB04:** PDF/OCR lab observation extraction *(Ajeet Shukla — Sprint 2)* | **PB05:** Timeline trends & conflict alerts verification *(Akshat Agarwal — Sprint 2)* | **T02:** Perform unit, integration & white-box tests *(Ajeet Shukla)* |
| **PB06:** Evidence-cited AI clinical summary *(Ajeet Shukla — Sprint 2)* | | **T03:** Add login max-length validation & regression test *(Akshat Agarwal)* |

**7. Sprint review**

| Parameter | Observation |
| --- | --- |
| Total tasks | 5 |
| Completed tasks | 3 |
| In-progress tasks | 1 |
| Pending tasks | 1 |
| Challenges identified | Auth route rate-limiter (`limit: 20`) blocks burst traffic above 20 requests/15 min; bcrypt cost-12 hashing increases average login latency under concurrency |
| Further improvements | Automate Vitest & load testing in CI and complete Sprint 2 OCR extraction & AI summary testing |

**8. Screenshots:**

*(Open `document/Practical_13_Scrum_Board.html` in your browser using the Git Bash command below and attach a full screenshot showing To Do, In Progress, and Done.)*

```bash
start "" ~/Desktop/sedp_project/document/Practical_13_Scrum_Board.html
```

**9. Result:** Agile project management was demonstrated for CareFrame using an 8-item product backlog, 2 sprint plans, task allocation across all 4 team members, and a Scrum Board.
