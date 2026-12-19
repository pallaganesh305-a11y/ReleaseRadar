# ReleaseRadar — Testing & Verification Report

This document records the automated and interactive verification executed on **ReleaseRadar**.

## 1. Automated Test Suites

### Backend Integration Tests (Jest + Supertest + MongoDB)

- **Runner**: `npm test --prefix server` (`jest --runInBand`)
- **Database**: Real `mongod` v7.0.24 managed via `mongodb-memory-server` with a project-local binary cache (`server/.mongodb-binaries`) and isolated per-run storage (`server/.mongodb-tmp`).
- **Result**: **5 test suites passed, 21 tests passed** (0 skipped, 0 failed).

| Suite | Test Case | Status |
| --- | --- | --- |
| `tests/auth.test.js` | Registers a new developer and never returns password hash | Passed |
| `tests/auth.test.js` | Rejects duplicate email registration (`409`) | Passed |
| `tests/auth.test.js` | Logs in with valid credentials and creates `USER_LOGIN` audit log | Passed |
| `tests/auth.test.js` | Rejects invalid login credentials (`401`) | Passed |
| `tests/auth.test.js` | Blocks unauthorized access to protected routes (`401`) | Passed |
| `tests/auth.test.js` | Handles invalid registration input with `400` validation details | Passed |
| `tests/auth.test.js` | Allows authenticated user to update profile and change password | Passed |
| `tests/application.test.js` | Creates, lists, views, updates, and safely deletes an application (RBAC + auto-initialized environments) | Passed |
| `tests/application.test.js` | Prevents deleting an application with linked deployments (`409`) | Passed |
| `tests/deploymentIncidentWorkflow.test.js` | Rejects mismatched incident/deployment references and accepts matching references | Passed |
| `tests/deploymentIncidentWorkflow.test.js` | Enforces required `failureReason` for `Failed` deployments and rejects invalid status transitions | Passed |
| `tests/deploymentIncidentWorkflow.test.js` | Executes full E2E deployment failure → linked incident → investigation note → resolution → dashboard & audit trail verification | Passed |
| `tests/changeRequestDashboard.test.js` | Enforces Admin-only approval/rejection on change requests, updates environment state, verifies dashboard success rate calculation, and confirms read-only audit logs | Passed |
| `tests/changeRequestDashboard.test.js` | Returns `400` for malformed MongoDB ObjectId parameters | Passed |
| `tests/hardeningRegression.test.js` | Rejects environment synchronization failures instead of reporting deployment success | Passed |
| `tests/hardeningRegression.test.js` | Protects audit logs from application updates and permits authorized cleanup | Passed |
| `tests/hardeningRegression.test.js` | Escapes regex metacharacters safely in all 5 search endpoints | Passed |
| `tests/hardeningRegression.test.js` | Validates route `:id` params and query parameters with Zod | Passed |
| `tests/hardeningRegression.test.js` | Returns `403` for disallowed CORS origins and allows configured origin | Passed |
| `tests/hardeningRegression.test.js` | Prevents older deployments from overwriting newer environment state | Passed |
| `tests/hardeningRegression.test.js` | Short-circuits application aggregations when zero applications match | Passed |

### Frontend Component & Rule Tests (Vitest + React Testing Library)

- **Runner**: `npm test --prefix client` (`vitest run`)
- **Result**: **1 test file passed, 3 tests passed**.

| Suite | Test Case | Status |
| --- | --- | --- |
| `src/test/App.test.jsx` | Renders `LoginPage` with demo quick-fill buttons and form controls | Passed |
| `src/test/App.test.jsx` | Renders `RegisterPage` fields accurately | Passed |
| `src/test/App.test.jsx` | Renders `Badge` component and validates frontend transition rules | Passed |

### Frontend Production Build

- **Command**: `npm run build --prefix client`
- **Result**: Passed cleanly (`vite build`) with code-split chunks (`vendor`, `charts`, `icons`, `index`) and zero warnings.

## 2. Live Browser End-to-End Verification

Executed via headless Google Chrome over Chrome DevTools Protocol against the running Vite dev server (`http://localhost:5173`) proxied to Express (`http://localhost:5000`) and seeded MongoDB:

1. **Login**: Verified `/login`, clicked `Admin Demo`, signed in, and verified JWT redirect to `/dashboard`.
2. **Operations Dashboard**: Verified 6 live metric cards (`Total Applications`, `Total Deployments`, `Successful`, `Failed`, `Open Incidents`, `Success Rate`), Recharts `DeploymentTrendChart` and `StatusDistributionChart`, `Recent Deployments`, and `Recent Incidents`.
3. **Applications**: Registered `EdgeMetrics API`, verified automatic creation of `Development`, `Staging`, and `Production` environment records (`Not Deployed`).
4. **Deployment Failure → Incident Workflow**:
   - Created deployment `v1.0.0` (`Pending`) for `EdgeMetrics API` (`Production`).
   - Transitioned `Pending` → `In Progress` → `Failed` with failure reason `"Redis TLS certificate handshake failed in Production"`.
   - Triggered **Create Linked Incident** directly from the failed deployment banner, assigned to `Maya Lin (Developer)`.
   - Added investigation note (`Open` → `Investigating`) and resolved the incident with resolution details (`Resolved`).
5. **Change Requests**: Submitted a production change request and approved it as Admin.
6. **Environments, Activity & Audit Logs, Profile**: Verified rendering and full audit trail (`APPLICATION_CREATED`, `DEPLOYMENT_CREATED`, `DEPLOYMENT_STATUS_UPDATED`, `INCIDENT_CREATED`, `INCIDENT_UPDATED`, `INCIDENT_RESOLVED`, `CHANGE_REQUEST_CREATED`, `CHANGE_REQUEST_APPROVED`).
7. **Dashboard Recalculation**: Confirmed dashboard cards updated dynamically (`Total Applications`: `4 → 5`, `Total Deployments`: `11 → 12`).
8. **Browser Diagnostics**: `0` console errors, `0` uncaught page errors, `0` failed API responses (`>=400`).

## 3. Known Limitations

- **Simulated Infrastructure**: ReleaseRadar is a simulated deployment ledger and incident management platform. It does not execute real CI/CD pipelines or connect to AWS, Azure, or Kubernetes APIs.
- **Environment State**: Environment status cards reflect the latest deployment record recorded in MongoDB for each application/environment pair.
- **Local MongoDB Setup**: No system-wide `mongod` service was pre-installed on the development host; the backend connects to any standard `MONGODB_URI` (local MongoDB or MongoDB Atlas) and provides an explicit development-only `USE_MEMORY_DB=true` option using the project-local `mongodb-memory-server` binary.
- **Built-in Webview Host**: The IDE's built-in `webview_browser` script host was unavailable on this environment, so live browser E2E verification and screenshot captures were executed directly using local Google Chrome via Chrome DevTools Protocol (`playwright-core`).
