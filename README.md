# 💰 Smart Expense Tracker

A full-stack personal finance web application, built with **HTML, CSS, Vanilla JavaScript, Node.js, Express.js and MongoDB**. Users can record income and expenses, set monthly budgets, view charts and get rule-based saving suggestions. Every user's data is private and protected with **JWT authentication** and **bcrypt** password hashing.

> 2nd-year B.Tech CSE mini-project. For the abstract, architecture, DFD, ER diagram, flowchart, test cases and viva questions, see **[docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md)**.

---

## 1. Objectives

1. Help users **record** every income and expense in one place.
2. Show **where money goes** using charts built from real database data.
3. Let users **set budgets** and warn them **before** (80%) and **after** (100%) they overspend.
4. Give **smart, rule-based saving suggestions** without any paid AI service.
5. Keep each user's data **secure and private** (hashed passwords, JWT, ownership checks).

## 2. Features

| Module | What it does |
|---|---|
| 🔐 **Authentication** | Register, login, logout, bcrypt password hashing, JWT with expiry, protected pages and APIs, rate-limited failed logins |
| 📊 **Dashboard** | Total balance, monthly income / expenses / savings, savings rate, 6-month bar chart, recent transactions, monthly summary table, budget alerts, month selector |
| 💳 **Transactions** | Add / edit / delete (CRUD); search title and description; filter by type, category and date range; sort; pagination; totals of the filtered results |
| 🏷️ **Categories** | Food, Shopping, Travel, Education, Entertainment, Healthcare, Bills, Salary, Other |
| 🎯 **Budgets** | Overall monthly budget plus category-wise budgets, animated progress bars, ⚠️ warning at 80%, 🚨 alert when exceeded |
| 📈 **Analytics** | Doughnut (by category), pie (by payment method), bar (income vs expense per month), line (daily spending), each with a data table |
| 💡 **Smart Insights** | Highest spending category, comparison with last month, savings rate, 3-month trend, average daily spend, month-end projection, category comparison, rule-based tips |
| 🌗 **UI/UX** | Navy / purple / white / light-blue theme, sidebar navigation, cards, animations, **light/dark mode** (saved), fully responsive (mobile menu) |

## 3. Technologies Used

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3 (custom properties, grid, flexbox), Vanilla JavaScript (ES6+) |
| API calls | Fetch API |
| Charts / Icons | Chart.js 4 (CDN), Font Awesome 6 (CDN) |
| Backend | Node.js, Express.js 4 |
| Database | MongoDB with Mongoose 9 (ODM) |
| Security | bcrypt (password hashing), jsonwebtoken (JWT), dotenv (environment variables), cors |
| Dev tool | nodemon (auto-restart on save) |

## 4. Prerequisites

| Software | Version | Check with |
|---|---|---|
| Node.js | 18 or newer (tested on 20.16) | `node -v` |
| npm | comes with Node | `npm -v` |
| MongoDB | Community Server 6/7/8 **or** a free MongoDB Atlas cluster | `mongod --version` |
| Browser | Chrome / Edge / Firefox | |
| VS Code | any | |

An internet connection is needed the first time pages load, for Chart.js, Font Awesome and the Google font (all from CDNs).

## 5. MongoDB Setup (choose ONE)

### Option A: Local MongoDB (recommended for the lab or viva)
1. Download **MongoDB Community Server** from https://www.mongodb.com/try/download/community (Windows, MSI).
2. During setup choose **"Complete"** and tick **"Install MongoD as a Service"**. MongoDB then starts automatically with Windows.
3. Check that it is running (PowerShell):
   ```powershell
   Get-Service MongoDB          # Status should be "Running"
   mongosh                      # opens the Mongo shell; type  exit  to quit
   ```
4. Keep the default connection string in `.env`: `MONGO_URI=mongodb://127.0.0.1:27017/smart_expense_tracker`

> The database and collections (`users`, `transactions`, `budgets`) are created **automatically** the first time data is saved.

### Option B: MongoDB Atlas (cloud, free)
1. Create a free account at https://www.mongodb.com/cloud/atlas and create a **free M0 cluster**.
2. Under **Database Access**, add a database user and password.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for testing only).
4. Click **Connect → Drivers** and copy the connection string, then put it in `.env`:
   `MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smart_expense_tracker`

## 6. Environment Variables (`backend/.env`)

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | Port of the Express server |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/smart_expense_tracker` | MongoDB connection string |
| `JWT_SECRET` | 96 random hex characters | Secret key that signs login tokens. **Keep it private.** |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime (`1h`, `12h`, `1d`, `7d`) |
| `NODE_ENV` | `development` | Use `production` to hide internal error details |

`.env` is listed in `.gitignore`, so your secrets are never committed. Only `.env.example` is shared.

## 7. Installation & Running (exact VS Code terminal commands)

Open the project folder in VS Code, then open a terminal with **Ctrl + `** (PowerShell):

```powershell
# 1. Go into the backend folder
cd backend

# 2. Install dependencies (creates node_modules)
npm install

# 3. Create your .env file from the example
Copy-Item .env.example .env

# 4. Generate a strong JWT secret and paste it into .env as JWT_SECRET=...
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 5. (Optional) Load demo data: demo@example.com / demo1234
npm run seed

# 6. Start the server (auto-restarts when you save a file)
npm run dev
```

You should see:
```
✅ MongoDB connected: 127.0.0.1/smart_expense_tracker
🚀 Server running at http://localhost:5000
```

Now open **http://localhost:5000** in the browser. Express serves both the API and the frontend pages, so no separate frontend server is needed.

| Command (inside `backend/`) | What it does |
|---|---|
| `npm run dev` | Start with nodemon (development) |
| `npm start` | Start with node (production) |
| `npm run seed` | Create/refresh the demo user with 4 months of sample data |
| `npm run test:api` | Run the 58 automated API tests (start the server first, in another terminal) |

> **Using VS Code Live Server instead?** It also works: open `frontend/index.html` with Live Server (port 5500). The frontend then calls the API at `http://localhost:5000`, so the backend must still be running.

## 8. Folder Structure

```
smart-expense-tracker/
├── README.md                     ← you are here
├── .gitignore
├── docs/
│   └── PROJECT_REPORT.md         ← abstract, architecture, DFD, ER, flowchart, tests, viva Q&A
├── backend/
│   ├── server.js                 ← entry point: middleware, routes, static files, start server
│   ├── seed.js                   ← optional demo data
│   ├── package.json
│   ├── .env.example              ← template for .env
│   ├── config/
│   │   ├── db.js                 ← MongoDB connection
│   │   └── constants.js          ← categories, payment methods, budget rules
│   ├── models/                   ← Mongoose schemas
│   │   ├── User.js
│   │   ├── Transaction.js
│   │   └── Budget.js
│   ├── controllers/              ← business logic for each feature
│   │   ├── authController.js
│   │   ├── transactionController.js
│   │   ├── budgetController.js
│   │   ├── dashboardController.js
│   │   ├── analyticsController.js
│   │   └── insightController.js
│   ├── routes/                   ← URL → controller mapping
│   │   ├── authRoutes.js
│   │   ├── transactionRoutes.js
│   │   ├── budgetRoutes.js
│   │   └── reportRoutes.js       ← /dashboard, /analytics, /insights
│   ├── middleware/
│   │   ├── authMiddleware.js     ← verifies JWT ("protect")
│   │   ├── errorMiddleware.js    ← 404 + central error handler
│   │   └── rateLimiter.js        ← limits failed login/register attempts
│   ├── utils/
│   │   ├── asyncHandler.js       ← passes async errors to the error handler
│   │   ├── validators.js         ← input validation
│   │   ├── dateUtils.js          ← month/date helpers
│   │   └── financeHelpers.js     ← shared MongoDB aggregations
│   └── tests/
│       └── api.test.js           ← 58 automated API tests
└── frontend/
    ├── index.html                ← landing page
    ├── login.html  register.html
    ├── dashboard.html  transactions.html  budgets.html
    ├── analytics.html  insights.html  404.html
    ├── favicon.svg
    ├── css/style.css             ← all styles + light/dark theme
    └── js/
        ├── theme.js              ← light/dark mode
        ├── utils.js              ← formatting, XSS escaping, colors, toasts
        ├── api.js                ← fetch wrapper + token storage
        ├── layout.js             ← sidebar, top bar, auth guard, modals
        ├── auth.js               ← login & register forms
        ├── transactionForm.js    ← shared add/edit transaction pop-up
        ├── dashboard.js  transactions.js  budgets.js
        └── analytics.js  insights.js
```

## 9. API Endpoints

Base URL: `http://localhost:5000/api`. 🔒 means the request needs the header `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | Create an account, returns `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | Log in, returns `{ token, user }` |
| GET 🔒 | `/auth/me` | – | Current user's profile |

### Transactions 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/transactions?search=&type=&category=&startDate=&endDate=&sort=&page=&limit=` | List with filters, pagination and totals |
| GET | `/transactions/:id` | One transaction |
| POST | `/transactions` | Create: `{ title, amount, type, category, date (YYYY-MM-DD), paymentMethod, description? }` |
| PUT | `/transactions/:id` | Update (same body as create) |
| DELETE | `/transactions/:id` | Delete |

`sort` = `newest` \| `oldest` \| `highest` \| `lowest`

### Budgets 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/budgets?month=YYYY-MM` | Budgets with `spent`, `remaining`, `percent`, `status` (safe / warning / exceeded) plus a summary |
| POST | `/budgets` | Create: `{ category ("Overall" or a category), month: "YYYY-MM", limit }` |
| PUT | `/budgets/:id` | Update |
| DELETE | `/budgets/:id` | Delete |

### Reports 🔒
| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard?month=YYYY-MM` | Balance, month stats, recent transactions, 6-month summary, budget alerts |
| GET | `/analytics?month=YYYY-MM&months=3\|6\|12` | Category, payment-method, monthly and daily chart data |
| GET | `/insights?month=YYYY-MM` | Highlights, 3-month summary, category comparison, suggestions |

### Public
| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Server status |
| GET | `/meta` | Lists of categories, types, payment methods and budget categories |

**Status codes used:** 200 OK, 201 Created, 400 Bad input, 401 Not logged in / bad token, 404 Not found (or not yours), 409 Duplicate, 413 Body too large, 429 Too many failed logins, 500 Server error.

## 10. Security Measures

- Passwords hashed with **bcrypt** (10 salt rounds); the hash is never sent to the client (`select: false`).
- **JWT** signed with a secret from `.env`, with an expiry (`JWT_EXPIRES_IN`); an expired token gives 401 and the user is logged out.
- **Ownership on every query**: `{ _id: id, user: req.user._id }`. A user can never read, edit or delete another user's data (they get a 404). The `user` field is always taken from the token, never from the request body.
- **Validation** on the server (types, enums, lengths, dates, amounts) and in the browser.
- **NoSQL-injection safe**: only real strings are accepted, so objects like `{ "$gt": "" }` are rejected.
- **Regex-safe search**: user search text is escaped.
- **XSS-safe frontend**: all user text is escaped (`escapeHtml` / `textContent`) before it is displayed.
- **Brute-force protection**: at most 20 failed login/register attempts per IP every 15 minutes.
- Same error message for "wrong email" and "wrong password", so it does not reveal which emails exist.
- 10 KB request-body limit, basic security headers, no stack traces in production.

## 11. Testing

- **Automated API tests:** `npm run test:api` runs 58 checks (auth, validation, CRUD, search and filters, ownership, budgets, reports, error handling). Result: **58 passed, 0 failed**.
- **End-to-end UI tests:** run in headless Microsoft Edge (46 checks covering register, add/edit/delete, search, filters, budgets, charts, theme, logout, route protection and the mobile menu).
- The full manual test-case table is in [docs/PROJECT_REPORT.md](docs/PROJECT_REPORT.md#8-test-cases).

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| `MongoDB connection failed` / `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Run `Get-Service MongoDB` and start it with `Start-Service MongoDB` (in an admin PowerShell), or use Atlas. |
| `MONGO_URI and JWT_SECRET must be set` | You forgot to create `backend/.env` (step 3). |
| `EADDRINUSE: port 5000` | Another program uses port 5000. Change `PORT` in `.env` or close the other program. |
| "Cannot reach the server" toast | The backend is not running. Start it with `npm run dev`. |
| `429 Too many failed attempts` | 20 failed logins within 15 minutes. Wait, or restart the server (the counter is in memory). |
| Charts or icons are missing | No internet: the Chart.js and Font Awesome CDNs could not load. |
| Redirected to the login page | Your token expired (`JWT_EXPIRES_IN`). Log in again. |

## 13. Deployment (free): MongoDB Atlas + Render

1. **Database:** create a free **M0 cluster** on MongoDB Atlas (see section 5, Option B). In **Network Access** allow `0.0.0.0/0`, because Render's IP addresses change. Copy the connection string.
2. **Code:** push this repository to GitHub (`.env` and `node_modules` are git-ignored, so they are never uploaded).
3. **Server:** on https://render.com click **New → Web Service**, connect the GitHub repo, then set:
   | Setting | Value |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | Free |
4. Under **Environment**, add `MONGO_URI` (Atlas string), `JWT_SECRET` (a **new** long random string), `JWT_EXPIRES_IN=1d` and `NODE_ENV=production`. Render sets `PORT` itself.
5. Click **Deploy**. Your app goes live at `https://<your-service>.onrender.com`. Optionally, run `npm run seed` once locally with `MONGO_URI` pointing to Atlas, to load the demo account.

> The free Render plan sleeps after ~15 minutes of no traffic, so the first request after that takes 30–60 seconds. Open the site a minute before a demo.

## 14. Future Scope

- Export transactions to **CSV / PDF**; import bank statements.
- **Recurring transactions** (rent, subscriptions) and bill reminders by email.
- Multiple currencies and accounts (bank, cash, card wallets).
- Store the JWT in an **httpOnly cookie** with refresh tokens, plus password reset by email and 2FA.
- Shared/family budgets and savings goals with deadlines.
- ML-based expense forecasting and automatic categorisation from receipt photos (OCR).
- Progressive Web App (offline mode, installable) or a mobile app.
- Deployment with Docker on Render / Railway, with MongoDB Atlas.
