# Smart Expense Tracker: Project Report

> Diagrams are written in **Mermaid**. They render automatically on GitHub, and in VS Code with the extension *"Markdown Preview Mermaid Support"* (press `Ctrl+Shift+V`). To put them in a Word/PDF report, paste each diagram into https://mermaid.live and export it as PNG.

---

## 1. Abstract

Managing personal finances is difficult for students and young earners because expenses are scattered across cash, UPI and cards, and there is no clear picture of where money goes. **Smart Expense Tracker** is a full-stack web application that lets users securely record income and expenses, organise them into categories, set monthly and category-wise budgets, and visualise their spending with interactive charts.

The frontend is built with **HTML5, CSS3 and Vanilla JavaScript**, and talks to a **RESTful API** built with **Node.js and Express.js** using the **Fetch API**. Data is stored in **MongoDB** through **Mongoose** models (User, Transaction, Budget). Security uses **bcrypt** password hashing, **JWT** token authentication with expiry, server-side validation, and an ownership check on every database query, so each user can only access their own records.

All dashboard figures are computed live with **MongoDB aggregation pipelines**. Charts are drawn with **Chart.js**. A **rule-based insights engine** (no paid AI) finds the highest spending category, compares the month with the previous one, calculates the savings rate and trends, and gives practical saving suggestions. The system was verified with 58 automated API tests and 46 end-to-end browser checks.

**Keywords:** Expense tracking, Budget management, REST API, Node.js, Express, MongoDB, JWT, bcrypt, Chart.js, Rule-based insights.

---

## 2. Introduction

### 2.1 Problem statement
People often do not know how much they spend each month or on what. Paper diaries and spreadsheets are tedious, and give no alerts or analysis. Many finance apps are complex, ad-filled or need bank linking.

### 2.2 Proposed solution
A simple, secure web app where a user can:
- add each income or expense in a few seconds,
- set spending limits and be warned at 80% and at 100%,
- see charts and tables that explain their spending,
- receive automatic, understandable saving tips.

### 2.3 Objectives
1. Implement secure user registration and login (bcrypt + JWT).
2. Provide complete CRUD for transactions, with search, filters, sorting and pagination.
3. Provide monthly and category-wise budgets with progress tracking and alerts.
4. Generate analytics (doughnut, pie, bar, line charts) from real MongoDB data.
5. Generate rule-based smart insights and saving suggestions.
6. Keep every user's data isolated and validated.

### 2.4 Scope
Single-currency (INR) personal use, for any number of users, each with private data. Runs locally or on any Node.js host with MongoDB.

---

## 3. System Requirements

| Hardware | Software |
|---|---|
| Any PC/laptop with 4 GB RAM or more | Windows / Linux / macOS |
| 500 MB free disk space | Node.js 18+, npm |
| Internet (for CDN libraries) | MongoDB 6+ or MongoDB Atlas |
| | Modern browser (Chrome / Edge / Firefox), VS Code |

---

## 4. System Architecture

The app follows a **3-tier client–server architecture**, and the backend follows an **MVC-style** structure (Model, Route, Controller, Middleware).

```mermaid
flowchart LR
    subgraph Client["Tier 1: Presentation (Browser)"]
        HTML["HTML pages"] --- CSS["CSS (light/dark theme)"]
        HTML --- JS["Vanilla JS + Fetch API"]
        JS --- CH["Chart.js"]
        JS --- LS[("localStorage: JWT token")]
    end

    subgraph Server["Tier 2: Application (Node.js + Express)"]
        R["Routes"] --> MW["Middleware: JSON parser, CORS, rate limiter, protect (JWT)"]
        MW --> C["Controllers: auth, transactions, budgets, dashboard, analytics, insights"]
        C --> U["Utils: validators, date helpers, aggregation helpers"]
        C --> M["Mongoose Models: User, Transaction, Budget"]
        EH["Error handler"]
    end

    subgraph DB["Tier 3: Data"]
        MDB[("MongoDB: users, transactions, budgets")]
    end

    JS -- "HTTP/JSON + Authorization: Bearer token" --> R
    C -- "JSON response" --> JS
    M <--> MDB
```

**Text version (for a printed report):**
```
 ┌──────────────────────┐   HTTP + JSON (Fetch API)   ┌──────────────────────────┐   Mongoose   ┌─────────────┐
 │  BROWSER (Frontend)  │ ──────────────────────────► │  EXPRESS SERVER (Backend)│ ───────────► │   MongoDB   │
 │ HTML · CSS · JS      │   Authorization: Bearer JWT │ Routes → Middleware →    │ ◄─────────── │ users       │
 │ Chart.js · FontAwesome│ ◄────────────────────────── │ Controllers → Models     │              │ transactions│
 └──────────────────────┘        JSON response        └──────────────────────────┘              │ budgets     │
                                                                                               └─────────────┘
```

### 4.1 Request life-cycle (example: add a transaction)
```mermaid
sequenceDiagram
    actor U as User
    participant B as Browser (transactionForm.js)
    participant S as Express server
    participant P as protect middleware
    participant C as transactionController
    participant D as MongoDB

    U->>B: Fill form and click Save
    B->>B: Client-side validation
    B->>S: POST /api/transactions + Bearer token
    S->>P: verify JWT (signature + expiry)
    P->>D: User.findById(decoded.id)
    D-->>P: user
    P->>C: req.user = user
    C->>C: validateTransaction(body)
    C->>D: Transaction.create({...data, user: req.user._id})
    D-->>C: saved document
    C-->>B: 201 { message, transaction }
    B->>U: Toast "Transaction added" and the list refreshes
```

### 4.2 Modules
| Module | Files | Responsibility |
|---|---|---|
| Authentication | `authController`, `authMiddleware`, `rateLimiter`, `auth.js` | Register, login, JWT issue/verify, logout |
| Transactions | `transactionController`, `transactions.js`, `transactionForm.js` | CRUD, search, filter, sort, paginate |
| Budgets | `budgetController`, `financeHelpers.getBudgetsWithSpending`, `budgets.js` | Limits, spent %, status, alerts |
| Dashboard | `dashboardController`, `dashboard.js` | Balance, month stats, recent list, summary |
| Analytics | `analyticsController`, `analytics.js` | Aggregated chart data and 4 charts |
| Insights | `insightController`, `insights.js` | Rule engine for tips |
| Common | `api.js`, `layout.js`, `utils.js`, `theme.js`, `errorMiddleware` | Fetch wrapper, layout, XSS escaping, theme, errors |

---

## 5. Data Flow Diagrams (DFD)

### 5.1 DFD Level 0 (Context diagram)
```mermaid
flowchart LR
    User(["👤 User"])
    System(("0<br/>Smart Expense<br/>Tracker System"))
    User -- "registration / login details,<br/>transactions, budgets, filters" --> System
    System -- "JWT token, dashboard figures,<br/>charts, alerts, insights" --> User
```

### 5.2 DFD Level 1
```mermaid
flowchart TB
    User(["👤 User"])

    P1(("1.0<br/>Authenticate<br/>User"))
    P2(("2.0<br/>Manage<br/>Transactions"))
    P3(("3.0<br/>Manage<br/>Budgets"))
    P4(("4.0<br/>Generate Dashboard<br/>& Analytics"))
    P5(("5.0<br/>Generate<br/>Insights"))

    D1[("D1 Users")]
    D2[("D2 Transactions")]
    D3[("D3 Budgets")]

    User -- "name, email, password" --> P1
    P1 -- "store hashed password" --> D1
    D1 -- "user record" --> P1
    P1 -- "JWT token" --> User

    User -- "transaction details + token" --> P2
    P2 -- "insert / update / delete" --> D2
    D2 -- "filtered list + totals" --> P2
    P2 -- "transaction list" --> User

    User -- "budget category, month, limit" --> P3
    P3 -- "save budget" --> D3
    D3 -- "budgets" --> P3
    D2 -- "month expenses" --> P3
    P3 -- "progress & alerts" --> User

    User -- "selected month / range" --> P4
    D2 -- "aggregated totals" --> P4
    D3 -- "budget status" --> P4
    P4 -- "cards, charts, tables" --> User

    D2 -- "current & previous month data" --> P5
    D3 -- "budget status" --> P5
    P5 -- "highlights & suggestions" --> User
```

---

## 6. ER Diagram (Database Design)

```mermaid
erDiagram
    USER ||--o{ TRANSACTION : "records"
    USER ||--o{ BUDGET : "sets"

    USER {
        ObjectId _id PK
        String name "2-50 chars"
        String email UK "unique, lowercase"
        String password "bcrypt hash, select:false"
        Date createdAt
        Date updatedAt
    }
    TRANSACTION {
        ObjectId _id PK
        ObjectId user FK "ref User, indexed"
        String title "max 60"
        Number amount "0.01 to 100000000"
        String type "income or expense"
        String category "9 fixed values"
        Date date
        String paymentMethod "Cash, UPI, Debit Card, ..."
        String description "optional, max 200"
        Date createdAt
        Date updatedAt
    }
    BUDGET {
        ObjectId _id PK
        ObjectId user FK "ref User"
        String category "Overall or a category"
        String month "YYYY-MM"
        Number limit "min 1"
        Date createdAt
        Date updatedAt
    }
```

**Relationships**
- One **User** has many **Transactions** (1 : N), linked by `Transaction.user`.
- One **User** has many **Budgets** (1 : N), linked by `Budget.user`.
- Each `(user, category, month)` combination in **Budget** is unique (a compound unique index).

**Indexes:** `users.email` (unique), `transactions {user, date}`, `budgets {user, category, month}` (unique).

**Why MongoDB?** The data is document-shaped (one JSON-like object per transaction), the schema is flexible for future fields, and the aggregation pipeline (`$match`, `$group`, `$sum`, `$dateToString`) computes totals and charts quickly on the server.

---

## 7. Flowcharts

### 7.1 Login & protected-route flow
```mermaid
flowchart TD
    A([Start]) --> B[User opens login page]
    B --> C[/Enter email & password/]
    C --> D{Valid format?}
    D -- No --> E[Show error message] --> C
    D -- Yes --> F[POST /api/auth/login]
    F --> G{Failed attempts > 20?}
    G -- Yes --> H[429 Too many attempts] --> C
    G -- No --> I{User exists AND<br/>bcrypt.compare OK?}
    I -- No --> J[401 Invalid email or password] --> C
    I -- Yes --> K[Sign JWT with expiry]
    K --> L[Save token in localStorage]
    L --> M[Open dashboard]
    M --> N[Every API call sends Bearer token]
    N --> O{protect: token valid<br/>and not expired?}
    O -- Yes --> P[Return user's own data] --> Q([Show page])
    O -- No --> R[401 → clear token → redirect to login] --> B
```

### 7.2 Add transaction & budget check flow
```mermaid
flowchart TD
    A([Click Add Transaction]) --> B[/Fill type, title, amount, date,<br/>category, payment method/]
    B --> C{Client validation OK?}
    C -- No --> D[Show error in form] --> B
    C -- Yes --> E[POST /api/transactions]
    E --> F{Server validation OK?}
    F -- No --> G[400 with error list] --> D
    F -- Yes --> H[Save with user = req.user._id]
    H --> I[Refresh dashboard / list]
    I --> J[Recalculate month spending per category]
    J --> K{spent > limit?}
    K -- Yes --> L[Status: EXCEEDED → red alert]
    K -- No --> M{spent ≥ 80% of limit?}
    M -- Yes --> N[Status: WARNING → amber alert]
    M -- No --> O[Status: SAFE → green bar]
    L --> P([End])
    N --> P
    O --> P
```

### 7.3 Smart insights rule engine
```mermaid
flowchart TD
    A([GET /api/insights?month=M]) --> B[Aggregate: totals for M and M-1,<br/>expense by category, last 3 months, budgets]
    B --> C{Any transactions in M?}
    C -- No --> C1[Tip: add data]
    C -- Yes --> D{Savings < 0?}
    D -- Yes --> D1[Danger: spending > income]
    D -- No --> E{Savings rate < 20%?}
    E -- Yes --> E1[Warning: follow the 50/30/20 rule]
    E -- No --> E2[Success: great saving habit]
    D1 & E1 & E2 --> F{Top category > 40%?}
    F -- Yes --> F1[Tip: reduce top category by 10%]
    F -- No --> G
    F1 --> G{Expenses vs last month}
    G -- "> +10%" --> G1[Warning: expenses increased]
    G -- "< -10%" --> G2[Success: expenses decreased]
    G -- otherwise --> H
    G1 & G2 --> H[Check: category jumps > 25%, Food > 30%,<br/>Shopping + Entertainment > 30%, 3-month rising trend,<br/>month-end projection > income, budgets exceeded/warning, no budgets]
    H --> I([Return highlights + suggestions])
    C1 --> I
```

---

## 8. Test Cases

All the cases below were **actually executed**: API cases by `backend/tests/api.test.js` (58 checks), and UI cases by an end-to-end script driving headless Microsoft Edge (46 checks). Final result: **all passed**.

### 8.1 Authentication
| ID | Test case | Input | Expected result | Status |
|---|---|---|---|---|
| TC01 | Register with invalid data | name "A", email "bad", password "123" | 400 with validation messages | ✅ Pass |
| TC02 | Password without a number | "abcdef" | 400 "must contain a letter and a number" | ✅ Pass |
| TC03 | Valid registration | valid name/email/password | 201, token returned, no password in response | ✅ Pass |
| TC04 | Duplicate email (different case) | same email again | 409 "Email is already registered" | ✅ Pass |
| TC05 | Login with wrong password | correct email, wrong password | 401 "Invalid email or password" | ✅ Pass |
| TC06 | NoSQL injection in login | `email: { "$gt": "" }` | 400, rejected | ✅ Pass |
| TC07 | Valid login | correct credentials | 200 + token, redirect to dashboard | ✅ Pass |
| TC08 | Access API without token | GET /auth/me | 401 | ✅ Pass |
| TC09 | Tampered / invalid token | random token | 401, UI redirects to login | ✅ Pass |
| TC10 | Expired token | token with past expiry | 401 "Session expired" | ✅ Pass |
| TC11 | Malformed JSON body | `{bad json` | 400 "Invalid JSON" | ✅ Pass |
| TC12 | Register: passwords don't match (UI) | different confirm password | Form error, no request sent | ✅ Pass |
| TC13 | Logout | click Logout | Token removed, redirect to login | ✅ Pass |
| TC14 | Open dashboard when logged out | visit /dashboard.html | Redirect to login | ✅ Pass |
| TC15 | Brute-force protection | 21 wrong logins from one IP | Blocked with 429 | ✅ Pass |

### 8.2 Transactions
| ID | Test case | Input | Expected result | Status |
|---|---|---|---|---|
| TC16 | Add income | Salary ₹50,000 | 201, saved | ✅ Pass |
| TC17 | Add expense with decimals | ₹450.555 | Saved as ₹450.56 | ✅ Pass |
| TC18 | Add with invalid fields | empty title, -5, bad date 2026-02-31 | 400 listing all errors | ✅ Pass |
| TC19 | Salary as an expense | type expense, category Salary | 400; UI hides Salary for expenses | ✅ Pass |
| TC20 | Empty form submit (UI) | click Save | "Please enter a title" | ✅ Pass |
| TC21 | List with totals | GET /transactions | 3 rows, income/expense totals correct | ✅ Pass |
| TC22 | Search title / description | "piz", "FRIDAY" | Case-insensitive match | ✅ Pass |
| TC23 | Regex characters in search | ".*" | Treated as text, 0 results | ✅ Pass |
| TC24 | Filter by type / category / date range | income; Shopping; today–today | Correct rows | ✅ Pass |
| TC25 | Sort + pagination | sort=highest, limit=1, page=2 | Correct row, 3 pages | ✅ Pass |
| TC26 | Edit transaction (UI) | amount 1500 → 1800 | Form pre-filled, saved, totals updated | ✅ Pass |
| TC27 | Delete: cancel, then confirm (UI) | Cancel, then Delete | Row kept after Cancel; removed after Delete | ✅ Pass |
| TC28 | XSS attempt in title | `<img src=x onerror=...>` | Shown as plain text, script not executed | ✅ Pass |
| TC29 | Invalid id | /transactions/not-an-id | 400 | ✅ Pass |

### 8.3 Ownership / security
| ID | Test case | Expected result | Status |
|---|---|---|---|
| TC30 | User B lists transactions | Sees 0 of User A's records | ✅ Pass |
| TC31 | User B GET/PUT/DELETE User A's transaction | 404 for all | ✅ Pass |
| TC32 | User B sends `user: <A's id>` in body | Ignored; saved under B | ✅ Pass |
| TC33 | User B deletes User A's budget | 404 | ✅ Pass |

### 8.4 Budgets
| ID | Test case | Input | Expected result | Status |
|---|---|---|---|---|
| TC34 | Create budget | Food ₹700 | 201 | ✅ Pass |
| TC35 | Duplicate budget | Food, same month | 409; UI shows "already exists" | ✅ Pass |
| TC36 | Invalid budget | Salary, month 2026-13, limit 0 | 400 | ✅ Pass |
| TC37 | Warning status | spent 600 / 700 | warning, 85.71% | ✅ Pass |
| TC38 | Exceeded status | spent 3000 / 2000 | exceeded, red alert | ✅ Pass |
| TC39 | Overall budget | 3600 / 10000 | safe, spent = all expenses | ✅ Pass |
| TC40 | Edit budget / change into a duplicate | limit → 5000; category → existing one | 200; 409 | ✅ Pass |
| TC41 | Delete budget (UI) | confirm delete | Card removed | ✅ Pass |

### 8.5 Dashboard, analytics, insights, UI
| ID | Test case | Expected result | Status |
|---|---|---|---|
| TC42 | Dashboard balance & savings | Balance = income − expense; savings rate correct | ✅ Pass |
| TC43 | Dashboard recent list & 6-month summary | 5 latest items; 6 months incl. empty ones | ✅ Pass |
| TC44 | Dashboard budget alerts | Only warning/exceeded budgets shown | ✅ Pass |
| TC45 | Analytics charts | Doughnut, pie, bar and line all drawn; data tables filled | ✅ Pass |
| TC46 | Analytics range 12 months | Bar chart has 12 labels | ✅ Pass |
| TC47 | Insights | Correct highest category and %; suggestions incl. "budget exceeded" | ✅ Pass |
| TC48 | Insights for an empty month | "No data for this month" tip, no crash | ✅ Pass |
| TC49 | Dark mode | Theme switches, charts redraw, choice kept after reload | ✅ Pass |
| TC50 | Mobile view (390 px) | Hamburger menu opens the sidebar | ✅ Pass |
| TC51 | Unknown API route / page | JSON 404 / 404 page | ✅ Pass |
| TC52 | Browser console | No JavaScript errors on any page | ✅ Pass |

---

## 9. Viva Questions & Answers

**Q1. What is your project about?**
A full-stack web app that records income and expenses, sets budgets with alerts, shows charts and gives rule-based saving tips. The frontend is HTML/CSS/JS, the backend is Node + Express, and the database is MongoDB.

**Q2. Why Node.js and Express?**
Node.js runs JavaScript on the server, so the same language is used on frontend and backend. It is non-blocking (event loop), which suits I/O-heavy apps like this one. Express is a minimal framework for routing and middleware.

**Q3. Why MongoDB instead of MySQL?**
Transactions are naturally JSON documents, and MongoDB stores them directly. The schema is flexible, and the aggregation pipeline makes reports easy. Mongoose still adds a schema, validation and relationships (via `ref`).

**Q4. What is Mongoose?**
An ODM (Object Data Modeling) library for MongoDB. It provides schemas, validation, middleware (hooks) and easy query methods like `find`, `create` and `findOneAndUpdate`.

**Q5. What is a REST API? Give examples from your project.**
An API that uses HTTP methods on resources: `GET /api/transactions` (read), `POST` (create), `PUT /api/transactions/:id` (update), `DELETE` (delete). It is stateless and returns JSON.

**Q6. Explain JWT.**
A JSON Web Token has three Base64URL parts: **header** (algorithm), **payload** (here the user's `id` and `exp` expiry) and **signature** (HMAC-SHA256 of header and payload using `JWT_SECRET`). The server signs it at login; the client sends it in `Authorization: Bearer <token>`; the `protect` middleware verifies the signature and expiry. The payload is encoded, not encrypted, so no secrets go inside it.

**Q7. Why hash passwords? Why bcrypt?**
If the database leaks, plain passwords would be exposed. bcrypt is a slow, salted, one-way hash: each password gets a random salt (same password, different hash), and its cost factor (10 rounds) makes brute force expensive. Login uses `bcrypt.compare()`.

**Q8. What is a salt?**
Random data added to the password before hashing, which defeats pre-computed "rainbow tables". bcrypt stores the salt inside the hash string.

**Q9. How does logout work with JWT?**
JWT is stateless, so logout removes the token from `localStorage` on the client. The token also expires automatically (`JWT_EXPIRES_IN`). A production system could add a token blacklist or short-lived tokens with refresh tokens.

**Q10. How do you make sure one user can't see another user's data?**
Every query includes the owner: `Transaction.findOne({ _id: id, user: req.user._id })`. `req.user` comes from the verified token, never from the request body. If the record belongs to someone else, the query finds nothing, so the user gets 404. This was tested (TC30–TC33).

**Q11. What is middleware? Name yours.**
A function with `(req, res, next)` that runs before the route handler. Mine: `express.json()`, `cors()`, security headers, `authLimiter`, `protect`, `notFound` and `errorHandler`.

**Q12. Why `asyncHandler`?**
Express 4 does not catch errors thrown inside `async` functions. The wrapper catches the rejected promise and calls `next(err)`, so the central error handler sends a clean JSON error. This avoids a try/catch in every controller.

**Q13. Explain the MVC structure.**
**Model** = Mongoose schemas (data). **View** = HTML/CSS/JS frontend. **Controller** = functions with business logic. **Routes** map URLs to controllers. This makes the code organised and testable.

**Q14. What validation do you do, and why on both sides?**
Client-side validation gives quick feedback. Server-side validation is mandatory because anyone can bypass the browser with Postman. The server checks types, enums, lengths, valid dates (2026-02-31 is rejected), amount > 0 and that the month is YYYY-MM. Mongoose schema validation is a second layer.

**Q15. What is NoSQL injection and how did you prevent it?**
Sending objects like `{"email": {"$gt": ""}}` to change the meaning of a query. My `str()` helper accepts only real strings, so objects are rejected (TC06). Search text is also regex-escaped.

**Q16. What is XSS and how did you prevent it?**
Cross-Site Scripting is when user input containing `<script>` or `onerror=` runs in another page. All user data is escaped with `escapeHtml()` or inserted with `textContent` (TC28).

**Q17. How are the dashboard numbers calculated?**
With MongoDB aggregation: `$match` (this user, this date range) → `$group` by `type` with `$sum: '$amount'`. Balance = all-time income − all-time expense. Savings = month income − month expense. Savings rate = savings ÷ income × 100.

**Q18. Explain the aggregation pipeline for the monthly chart.**
`$match { user, date range }` → `$group { _id: { month: $dateToString('%Y-%m', date), type }, total: $sum amount }`. In JS I then fill in months with no data as 0, so the chart has no gaps.

**Q19. How does the budget warning work?**
For a month, I sum expenses per category (or all of them for "Overall"). percent = spent ÷ limit × 100. Status: `exceeded` if spent > limit, `warning` if percent ≥ 80, otherwise `safe`. The dashboard shows only warning and exceeded budgets.

**Q20. How are "Smart Insights" generated without AI?**
Using if/else rules on calculated numbers. For example: savings rate < 20% → suggest the 50/30/20 rule; top category > 40% → suggest cutting it 10% (with the exact saving); expenses up > 10% vs last month → warning; three months rising → trend warning; projected month spend (average daily spend × days) > income → warning; budget exceeded → alert.

**Q21. What is CORS and why is it used?**
Cross-Origin Resource Sharing: browsers block requests to a different origin (protocol, host or port) unless the server allows them. Here the server serves the frontend itself (same origin), but `cors()` lets VS Code Live Server (port 5500) also call the API on port 5000.

**Q22. What is the Fetch API? How do you send the token?**
A built-in browser function for HTTP requests that returns Promises. In `api.js`: `fetch(API_BASE + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(data) })`.

**Q23. What happens when the token expires while using the app?**
The API returns 401, and `apiRequest()` clears the token, stores a "Session expired" message and redirects to the login page.

**Q24. Why are environment variables used?**
To keep secrets (JWT secret, DB password) and configuration out of the code. `.env` is git-ignored; `.env.example` documents the variables.

**Q25. What HTTP status codes do you use?**
200 OK, 201 Created, 400 Bad Request (validation), 401 Unauthorized (no or bad token), 404 Not Found (also for records you don't own), 409 Conflict (duplicate email or budget), 413 Payload Too Large, 429 Too Many Requests, 500 Server Error.

**Q26. Why return 404 instead of 403 for another user's record?**
404 does not even reveal that the record exists, which is safer.

**Q27. How is pagination implemented?**
`skip((page − 1) × limit).limit(limit)`, plus `countDocuments(filter)` for the total, so pages = ⌈total ÷ limit⌉.

**Q28. What indexes did you create, and why?**
Unique `email` (fast login, no duplicates); `{user, date}` on transactions (fast "my transactions by date"); unique `{user, category, month}` on budgets (fast lookup, no duplicate budgets).

**Q29. How does dark mode work?**
CSS variables (`--bg`, `--card`, `--text` and so on) are redefined under `[data-theme="dark"]`. A button toggles the attribute on `<html>` and saves the choice in `localStorage`. `theme.js` loads in `<head>` to avoid a white flash, and charts redraw with dark colors on a `themechange` event.

**Q30. How did you make it responsive?**
CSS Grid with `auto-fit`/`minmax` and media queries at 1200, 900 and 600 px. Below 900 px the sidebar becomes a slide-in menu with a hamburger button.

**Q31. How did you choose chart colors?**
Each category has a fixed color that is the same in every chart, from a palette checked for color-blind safety, with separate light and dark versions. Charts also have legends, tooltips and a "Show data table" option, so color is never the only way to read them.

**Q32. Where is the JWT stored? Is it secure?**
In `localStorage`, which is simple and fine for a college project. Because XSS could read it, we escape all output. An httpOnly cookie would be more secure; this is listed in future scope.

**Q33. What is the rate limiter?**
An in-memory map of IP → failed attempts. After 20 failed login/register attempts in 15 minutes the server returns 429. This slows down password guessing. Successful logins are not counted.

**Q34. What is `select: false` on the password field?**
Mongoose does not return that field in queries unless explicitly requested (`.select('+password')`), which is done only in login.

**Q35. What is the `pre('save')` hook?**
Mongoose middleware that runs before saving a document. It hashes the password only when it is new or changed (`isModified('password')`).

**Q36. How did you test the project?**
With an automated API test script (58 checks covering auth, validation, CRUD, filters, ownership, budgets, reports and errors), an end-to-end browser script in headless Edge (46 checks), and the manual test-case table above. All passed.

**Q37. What are the limitations?**
Single currency, no bank import, no password reset by email, a token in localStorage, and rule-based (not ML) insights.

**Q38. What is `npm`, and what is `package.json`?**
npm is Node's package manager. `package.json` lists project metadata, scripts (`npm run dev`) and dependencies with versions; `npm install` downloads them into `node_modules`.

**Q39. What is nodemon?**
A dev tool that restarts the server automatically when files change.

**Q40. Difference between PUT and PATCH?**
PUT replaces the full resource (our edit form sends all fields), while PATCH updates only some fields.

---

## 10. Conclusion

The Smart Expense Tracker meets all of its objectives: secure authentication, complete transaction management, budgets with warnings, live analytics and rule-based insights, in a responsive, theme-able interface. The project shows practical use of REST API design, MVC organisation, NoSQL data modelling with aggregation, and web security fundamentals (hashing, JWT, validation, ownership checks, XSS and injection prevention).

## 11. References
1. Node.js documentation: https://nodejs.org/docs
2. Express.js guide: https://expressjs.com
3. MongoDB manual & aggregation: https://www.mongodb.com/docs/manual/
4. Mongoose documentation: https://mongoosejs.com/docs/
5. JSON Web Tokens (RFC 7519): https://jwt.io/introduction
6. Chart.js documentation: https://www.chartjs.org/docs/
7. OWASP Top 10 & cheat sheets: https://owasp.org
