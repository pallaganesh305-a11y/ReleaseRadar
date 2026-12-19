# ReleaseRadar

**Deployment Intelligence & Incident Management Platform**

ReleaseRadar is a full-stack MERN (MongoDB, Express.js, React, Node.js) operations platform for centralizing software deployment records, enforcing release lifecycle rules, linking deployment failures to incident investigations, governing change requests, and maintaining an immutable audit trail.

> **Disclaimer**: ReleaseRadar is a simulated deployment management platform. It tracks release records, environment states, incidents, and approvals in MongoDB and does not deploy workloads to AWS, Azure, or live production infrastructure.

---

## Problem Statement

Engineering teams frequently track deployments in CI logs, incidents in chat threads, and change approvals in spreadsheets. Without a single source of truth, failed releases are disconnected from incident post-mortems, invalid release transitions go unchecked, and audit trails are fragmented. ReleaseRadar unifies these workflows into one structured control plane.

## Key Features

- **JWT Authentication & RBAC**: Secure registration and login with `bcryptjs` password hashing, JWT bearer auth, profile & password management, and role-based access control (`Admin` vs `Developer`).
- **Operations Dashboard**: Live metrics calculated directly from MongoDB aggregations (total applications, deployments, successes, failures, open incidents, success rate), 14-day deployment trend area chart, status distribution donut chart, and recent activity feeds.
- **Application Registry**: Full CRUD with tech stack tags, repository URL validation, owner assignment, automatic environment initialization (`Development`, `Staging`, `Production`), and safe referential-integrity deletion checks.
- **Deployment Lifecycle Engine**: Tracks releases with strict state-machine validation (`Pending` → `In Progress` → `Successful` / `Failed`, `Successful` → `Rolled Back`) and requires a documented `failureReason` whenever a deployment is marked `Failed`.
- **Deployment Failure → Incident Workflow**: Failed deployments surface a direct **Create Linked Incident** flow that retains the MongoDB reference to the deployment, supports developer assignment, timestamped investigation notes (`Open` → `Investigating`), mandatory resolution details (`Resolved` → `Closed`), and automatic dashboard & audit updates.
- **Change Request Governance**: Developers submit change requests for target environments; only `Admin` users can approve or reject requests with recorded decision metadata.
- **Environments Matrix**: Displays simulated `Development`, `Staging`, and `Production` status derived from recorded deployments, with editable environment notes.
- **Immutable Activity & Audit Logs**: Backend services automatically record login, application, deployment, incident, and change request events in a read-only audit ledger.

---

## Technologies Used

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v7, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, Zod validation, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database**: MongoDB (Atlas / local `mongod`)
- **Testing**: Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library

---

## System Architecture

```text
┌───────────────────────────┐        HTTP / JSON (JWT)        ┌───────────────────────────────┐
│   React + Vite Frontend   │ ──────────────────────────────► │   Express.js REST API (/api)  │
│  Tailwind CSS + Recharts  │ ◄────────────────────────────── │  Helmet • CORS • Rate Limit   │
└───────────────────────────┘                                 └───────────────┬───────────────┘
                                                                              │
                                                                 Zod Validate │ RBAC Middleware
                                                                              ▼
                                                              ┌───────────────────────────────┐
                                                              │   Service & Business Layer    │
                                                              │ (State Machine • Audit Trail) │
                                                              └───────────────┬───────────────┘
                                                                              │ Mongoose ODM
                                                                              ▼
                                                              ┌───────────────────────────────┐
                                                              │      MongoDB (7 Schemas)      │
                                                              └───────────────────────────────┘
```

---

## Folder Structure

```text
ReleaseRadar/
├── package.json
├── render.yaml
├── DEPLOYMENT.md
├── TESTING.md
├── README.md
├── docs/
│   └── screenshots/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   ├── vite.config.js
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── components/
│       │   ├── charts/
│       │   ├── layout/
│       │   ├── modals/
│       │   ├── ui/
│       │   └── ProtectedRoute.jsx
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── test/
│       ├── utils/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── jest.config.js
    ├── package.json
    ├── src/
    │   ├── config/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── models/
    │   ├── routes/
    │   ├── scripts/
    │   │   └── seed.js
    │   ├── services/
    │   ├── utils/
    │   ├── validators/
    │   ├── app.js
    │   └── server.js
    └── tests/
```

---

## Database Models

1. **User**: `name`, `email` (unique), `password` (bcrypt-hashed, `select: false`), `role` (`Admin` | `Developer`), `jobTitle`, `lastLoginAt`, timestamps.
2. **Application**: `name` (unique), `description`, `repositoryUrl`, `techStack[]`, `owner` (ref `User`), `createdBy` (ref `User`), timestamps.
3. **Deployment**: `application` (ref `Application`), `environment` (`Development` | `Staging` | `Production`), `version`, `commitId`, `description`, `status`, `failureReason` (required when `Failed`), `deployedBy` (ref `User`), `startedAt`, `completedAt`, `statusHistory[]`, timestamps.
4. **Incident**: `title`, `description`, `application` (ref `Application`), `deployment` (ref `Deployment`, nullable), `severity` (`Low` | `Medium` | `High` | `Critical`), `status` (`Open` | `Investigating` | `Resolved` | `Closed`), `reportedBy`, `assignedTo`, `investigationNotes[]`, `resolutionDetails`, `resolvedBy`, `resolvedAt`, timestamps.
5. **ChangeRequest**: `title`, `requestedChanges`, `reason`, `application` (ref `Application`), `targetEnvironment`, `status` (`Pending` | `Approved` | `Rejected`), `requestedBy`, `approvalDetails` (`approver`, `decision`, `comment`, `decidedAt`), timestamps.
6. **Environment**: `name`, `application` (ref `Application`), `currentVersion`, `lastDeployment` (ref `Deployment`), `lastDeployedAt`, `deploymentStatus`, `notes`, unique compound index `{ application, name }`, timestamps.
7. **AuditLog**: `user` (ref `User`), `action`, `entityType`, `entityId`, `description`, `metadata`, `timestamp` (read-only via API).

---

## API Documentation

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <jwt_token>`.

| Module | Method & Path | Auth / Role | Description |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | API health check |
| Auth | `POST /api/auth/register` | Public (rate-limited) | Register Developer account |
| Auth | `POST /api/auth/login` | Public (rate-limited) | Authenticate & issue JWT |
| Auth | `GET /api/auth/profile` | Authenticated | Fetch current user profile |
| Auth | `PATCH /api/auth/profile` | Authenticated | Update name / job title |
| Auth | `PATCH /api/auth/change-password` | Authenticated | Change account password |
| Auth | `GET /api/auth/users` | Authenticated | List users for assignment dropdowns |
| Dashboard | `GET /api/dashboard/stats` | Authenticated | Compute live metrics, trends & distributions |
| Applications | `GET /api/applications` | Authenticated | List applications (`search`, `page`, `limit`) |
| Applications | `POST /api/applications` | Authenticated | Register application + initialize 3 environments |
| Applications | `GET /api/applications/:id` | Authenticated | Application details, environments & history |
| Applications | `PATCH /api/applications/:id` | Admin or Owner | Update application details |
| Applications | `DELETE /api/applications/:id` | Admin only | Delete application (blocked if linked records exist) |
| Deployments | `GET /api/deployments` | Authenticated | List deployments (`application`, `environment`, `status`, `search`) |
| Deployments | `POST /api/deployments` | Authenticated | Create deployment & sync environment state |
| Deployments | `GET /api/deployments/:id` | Authenticated | Deployment details, transition history & linked incidents |
| Deployments | `PATCH /api/deployments/:id/status` | Authenticated | Validate & execute status transition |
| Incidents | `GET /api/incidents` | Authenticated | List incidents (`status`, `severity`, `application`, `search`) |
| Incidents | `POST /api/incidents` | Authenticated | Report incident (optionally linked to a deployment) |
| Incidents | `GET /api/incidents/:id` | Authenticated | Incident details, linked deployment & notes |
| Incidents | `PATCH /api/incidents/:id` | Authenticated | Update status, assignee, or resolve incident |
| Incidents | `POST /api/incidents/:id/notes` | Authenticated | Append investigation note (`Open` → `Investigating`) |
| Change Requests | `GET /api/change-requests` | Authenticated | List change requests |
| Change Requests | `POST /api/change-requests` | Authenticated | Submit change request |
| Change Requests | `GET /api/change-requests/:id` | Authenticated | View change request details |
| Change Requests | `PATCH /api/change-requests/:id/review` | Admin only | Approve or reject a pending change request |
| Environments | `GET /api/environments` | Authenticated | List simulated environments by application/name |
| Environments | `PATCH /api/environments/:id` | Authenticated | Update environment notes |
| Audit Logs | `GET /api/audit-logs` | Authenticated | Query immutable audit logs (`entityType`, `search`) |

---

## Installation & Environment Configuration

### Prerequisites

- Node.js v18+ (tested on Node v24.17.0)
- MongoDB (MongoDB Atlas URI or local `mongod` instance)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/releaseradar
JWT_SECRET=replace_with_a_long_random_secret_string_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
AUTH_RATE_LIMIT_MAX=30
```

> Never commit `.env` files or real credentials to Git.

### 3. Seed Demo Data (Optional)

```bash
npm run seed
```

### 4. Run Backend and Frontend

In two terminals:

```bash
# Terminal 1: Start Express API on http://localhost:5000
npm run dev:server

# Terminal 2: Start Vite React app on http://localhost:5173
npm run dev:client
```

If no external `mongod` is installed locally during evaluation, you can also boot the dev server with an ephemeral in-memory MongoDB instance seeded on startup:

```powershell
$env:USE_MEMORY_DB="true"; $env:SEED_ON_BOOT="true"; node server/src/server.js
```

---

## Demo Credentials

Created by `server/src/scripts/seed.js` for local evaluation only:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@releaseradar.dev` | `Admin@1234` |
| **Developer** | `dev@releaseradar.dev` | `Dev@1234` |

---

## Screenshots

| Login | Operations Dashboard |
| --- | --- |
| ![Login](docs/screenshots/01-login.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |

| Applications | Deployment Failure Workflow |
| --- | --- |
| ![Applications](docs/screenshots/03-applications.png) | ![Failure Workflow](docs/screenshots/05-deployment-failure-workflow.png) |

| Incident Resolution | Change Requests |
| --- | --- |
| ![Incident Details](docs/screenshots/06-incident-details.png) | ![Change Requests](docs/screenshots/07-change-requests.png) |

| Environments | Activity & Audit Logs |
| --- | --- |
| ![Environments](docs/screenshots/08-environments.png) | ![Audit Logs](docs/screenshots/09-activity-logs.png) |

---

## Testing Instructions

Run backend integration tests (Jest + Supertest + real `mongodb-memory-server`):

```bash
npm run test:server
```

Run frontend component tests (Vitest + React Testing Library) and production build:

```bash
npm run test:client
npm run build:client
```

See [TESTING.md](./TESTING.md) for detailed test cases, execution results, and verification coverage.

---

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions for deploying:
- Database on **MongoDB Atlas**
- Backend API on **Render** (`render.yaml` included)
- Frontend SPA on **Vercel** (`client/vercel.json` included)

---

## Known Limitations & Future Improvements

### Known Limitations
- Simulated release tracking only (no live AWS/Azure/Kubernetes agent hooks).
- Single-organization workspace model without multi-tenant team partitioning.
- Real-time dashboard refresh relies on manual refresh or page navigation rather than WebSockets.

### Future Improvements
- WebSocket / SSE live stream for deployment status transitions and incident updates.
- Webhook integrations (GitHub Actions / GitLab CI) to ingest simulated deployment events automatically.
- CSV/JSON export for audit logs and compliance reporting.
- Multi-team workspaces and granular per-application permissions.

---

## Code0 AI Development Experience

> **Note**: This section contains placeholders to be completed after using the Code0 VS Code extension and independently verifying the results.

1. **Activity 1 — [Placeholder: Architecture / Boilerplate Assistance]**:
   - *Task*: `[Describe the specific Code0 prompt/task used in VS Code]`
   - *Verification*: `[Describe how you reviewed, tested, and validated the generated code]`
2. **Activity 2 — [Placeholder: Debugging / Validation Refinement]**:
   - *Task*: `[Describe the bug or validation rule investigated with Code0]`
   - *Verification*: `[Describe test cases or manual checks used to verify the fix]`
3. **Activity 3 — [Placeholder: UI Component / Refactoring]**:
   - *Task*: `[Describe the frontend or backend refactoring performed with Code0]`
   - *Verification*: `[Describe build/UI checks performed]`
4. **Activity 4 — [Placeholder: Test Case Generation / Documentation]**:
   - *Task*: `[Describe test cases or documentation reviewed with Code0]`
   - *Verification*: `[Describe actual test command output observed]`
