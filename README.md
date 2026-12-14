# Leave Management System

A Node.js, Express, MongoDB, and Jade web application for managing employee leave applications and manager approvals.

Employees can register under a manager, apply for leaves with weekend/date validation, and inspect their leave history. Managers can log in to review pending leave requests from their reporting employees and approve or reject them with a reason.

## Architecture

```text
Leave-Management-System/
├── app.js                     # Express app setup, MongoDB connection, session middleware, route mounting
├── bin/
│   └── index                  # HTTP server entrypoint (reads PORT from env, defaults to 3000)
├── config/
│   ├── database.js            # MongoDB URI loader (MONGODB_URI env var with local fallback)
│   └── schema.js              # Mongoose schemas for `employee` and `manager` collections
├── api/
│   └── api.js                 # Data-access layer, input validation, and bcryptjs password helpers
├── handler/
│   └── login.js               # Login authentication handler for employees and managers
├── routes/
│   ├── login.js               # GET/POST `/`
│   ├── logout.js              # GET `/logout`
│   ├── createManager.js       # GET/POST `/createManager`
│   ├── createEmployee.js      # GET/POST `/createEmployee`
│   ├── employeeHome.js        # GET/POST `/employeeHome`
│   ├── managerHome.js         # GET/PUT `/managerHome`
│   └── users.js               # GET `/users`
├── views/                     # Jade templates (login, registration, employee & manager dashboards)
├── public/                    # Static assets (Bootstrap, jQuery UI, employee.js, manager.js)
├── Dockerfile                 # Node.js 20 Alpine container image
└── docker-compose.yml         # 1-command App + MongoDB 7 stack
```

### Data Model (`config/schema.js`)

- **`manager` collection**: stores `mngr_name`, `mngr_email`, `mngr_id` (UUID), bcrypt-hashed `password`, `reportingEmployees` (list of employee emails), and `leaveAppliedEmployees`.
- **`employee` collection**: stores `emp_name`, `emp_email`, `emp_id` (UUID), bcrypt-hashed `password`, `emp_managerEmail`, and embedded `emp_leaves` (`leaveId`, `startDate`, `endDate`, `status`, `reason`).

## Routes & API Endpoints

| Method | Path | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | No | Renders the login page |
| `POST` | `/` | No | Authenticates an employee or manager (`email`, `password`) and starts a session |
| `GET` | `/createManager` | No | Renders the manager registration form |
| `POST` | `/createManager` | No | Registers a new manager (`name`, `email`, `password`) |
| `GET` | `/createEmployee` | No | Renders the employee registration form with available manager emails |
| `POST` | `/createEmployee` | No | Registers a new employee (`name`, `email`, `password`, `managerEmail`) and links them to their manager |
| `GET` | `/employeeHome` | Employee session | Displays the employee dashboard (leave application form + leave history) |
| `POST` | `/employeeHome` | Employee session | Submits a new leave request (`startDate`, `endDate`) with status `pending` |
| `GET` | `/managerHome` | Manager session | Displays pending leave requests for the manager's reporting employees |
| `PUT` | `/managerHome` | Manager session | Approves or rejects a reporting employee's leave (`action`: `Approve` \| `Reject`, `email`, `leaveId`, optional `rejectReason`) |
| `GET` | `/logout` | Session | Destroys the active session and redirects to `/` |
| `GET` | `/users` | No | Default Express template resource endpoint |

## Security Hardening Summary

The codebase was audited and hardened with the following improvements:

- **Repository Cleanup**: Removed ~1,900 committed `node_modules/` files, `.idea/` IDE configuration, and stale artifacts; added a Node.js `.gitignore`.
- **Environment-Based Secrets & DB URI**: Replaced the hardcoded dead mLab connection string and hardcoded Express session secret with `MONGODB_URI` and `SESSION_SECRET` loaded via `dotenv` (with safe local development defaults and startup warnings).
- **Session Cookie Hardening**: Configured `express-session` with `resave: false`, `saveUninitialized: false`, `httpOnly: true`, and `sameSite: 'lax'`, plus full session destruction on `/logout`.
- **Password Hashing**: Replaced plaintext password storage with `bcryptjs` hashing (`10` salt rounds) on manager/employee registration, while retaining constant-time verification fallback for any legacy records.
- **NoSQL Injection Prevention**: Enforced strict `typeof === 'string'` validation on emails, passwords, names, and leave parameters before querying MongoDB, and removed password fields from database query filters.
- **Authorization & Bug Fixes**:
  - Protected `PUT /managerHome` so only an authenticated manager can approve/reject leaves belonging to their own reporting employees.
  - Fixed Mongoose model re-compilation (`OverwriteModelError`) by registering `Employee` and `Manager` models once.
  - Fixed duplicate manager registration check (`loadManager(email)` instead of checking email + password).
  - Fixed leave status mismatch (`pending` vs `pending...`) so newly submitted employee leaves appear immediately in the manager dashboard.
  - Fixed `npm start` entrypoint in `package.json` (`node ./bin/index`).

## Environment Variables

Copy `.env.example` to `.env` and customize values as needed:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/leavemanagementsystem` | MongoDB connection string |
| `SESSION_SECRET` | *(ephemeral random secret in local dev)* | Secret key for signing session cookies (**required in production**) |
| `NODE_ENV` | `development` | Express environment mode (`development` or `production`) |

## Quick Start

### Option 1: Docker Compose (Recommended — 1-Command Startup)

Starts both the Node.js application and MongoDB 7 automatically:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

To stop and remove containers (keeping MongoDB data in the `mongo_data` volume):

```bash
docker compose down
```

### Option 2: Local Development (Node.js + MongoDB)

Prerequisites:
- Node.js 18+ (Node.js 20 recommended)
- A running MongoDB instance (local or remote)

Steps:

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with your MONGODB_URI and SESSION_SECRET

# 3. Start the server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser:
1. Click **Create Manager** to create a manager account.
2. Click **Create Employee** and assign the employee to that manager.
3. Log in as the employee to apply for leave and view leave history.
4. Log in as the manager to approve or reject pending leave requests.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
