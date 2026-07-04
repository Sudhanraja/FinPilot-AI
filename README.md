<div align="center">

# 🚀 FinPilot AI

### AI‑Powered Personal Finance Management System

*Take control of your money — track income, expenses, budgets, and goals, and get personalized financial guidance powered by Google Gemini.*

<br/>

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)

![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Status](https://img.shields.io/badge/Status-Active-success?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-Welcome-brightgreen?style=flat-square)

</div>

---

## 📑 Table of Contents

- [📖 Project Overview](#-project-overview)
- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [🏗️ Project Architecture](#️-project-architecture)
- [📂 Folder Structure](#-folder-structure)
- [⚙️ Installation Guide](#️-installation-guide)
- [🔐 Environment Variables](#-environment-variables)
- [🔗 API Endpoints](#-api-endpoints)
- [📸 Screenshots](#-screenshots)
- [🔮 Future Enhancements](#-future-enhancements)
- [🎓 Learning Outcomes](#-learning-outcomes)
- [👨‍💻 Author](#-author)
- [📜 License](#-license)

---

## 📖 Project Overview

**FinPilot AI** is a full‑stack personal finance management platform that helps users understand, plan, and improve their financial life — all in one clean, responsive dashboard.

Most people struggle to answer simple questions like *“Where did my money go this month?”*, *“Am I over budget?”*, or *“Am I on track to hit my savings goal?”*. Financial data is usually scattered across bank apps, spreadsheets, and memory — making it hard to act on.

**FinPilot AI solves this** by bringing everything together:

- 💰 A single place to record **income**, **expenses**, **budgets**, and **financial goals**.
- 📊 A visual **analytics dashboard** that turns raw transactions into insights (charts, trends, category breakdowns).
- 🤖 A built‑in **AI Financial Advisor** powered by **Google Gemini** that analyzes the user's real data and offers personalized advice, budget recommendations, and goal guidance.

The result is a secure, production‑style application that demonstrates end‑to‑end engineering: a **React** single‑page frontend, a **FastAPI** REST backend, **JWT** authentication, a **PostgreSQL** database via **SQLAlchemy**, and a real **LLM integration**.

---

## ✨ Features

| Category | Feature | Description |
| :--- | :--- | :--- |
| 🔐 **Auth** | User Registration | Create an account with full name, email, phone, occupation & income |
| 🔐 **Auth** | User Login (JWT) | Secure email/password login issuing a JWT access token |
| 🔐 **Auth** | Persistent Login | Session survives page reloads via a stored JWT |
| 🔐 **Auth** | OTP Verification | Email/phone changes are confirmed with a one‑time password |
| 🔐 **Auth** | Secure Logout | Clears the session token and returns to login |
| 🔐 **Auth** | Protected Routes | Frontend & backend guard every private page/endpoint |
| 📊 **Dashboard** | Overview Dashboard | Total income, expenses, savings & this‑month summary at a glance |
| 📊 **Dashboard** | Recent Transactions | Latest income & expense activity, unified and sorted |
| 📊 **Dashboard** | Monthly Summary | Income vs. expense totals for the current month |
| 💵 **Income** | Income Management (CRUD) | Create, read, update & delete income sources |
| 🧾 **Expense** | Expense Management (CRUD) | Track categorized spending with full CRUD |
| 🎯 **Budget** | Budget Management (CRUD) | Set per‑category, per‑month limits with live spend tracking |
| 🏆 **Goals** | Financial Goals (CRUD) | Set savings targets & track real progress toward them |
| 📈 **Analytics** | Analytics Dashboard | Income vs. expense, category breakdown & goal progress |
| 📈 **Analytics** | Interactive Charts | Bar, pie & line charts rendered with **Recharts** |
| 🤖 **AI** | AI Financial Advisor | Chat & recommendations powered by **Google Gemini** |
| 🤖 **AI** | Smart Recommendations | Budget, goal & savings advice from the user's real data |
| 💻 **UX** | Responsive UI | Works cleanly across desktop, tablet & mobile |
| ⚙️ **API** | REST API | Clean, documented REST API built with **FastAPI** |
| 🗄️ **DB** | PostgreSQL | Reliable relational storage via **SQLAlchemy ORM** |

---

## 🛠️ Tech Stack

### 🎨 Frontend
| Technology | Purpose |
| :--- | :--- |
| **React** | Component‑based UI library |
| **Vite** | Lightning‑fast build tool & dev server |
| **React Router** | Client‑side routing & protected routes |
| **Axios** | HTTP client with a centralized service layer & JWT interceptor |
| **Recharts** | Declarative charting for the analytics dashboard |
| **CSS** | Custom, theme‑driven styling (emerald design system) |

### ⚙️ Backend
| Technology | Purpose |
| :--- | :--- |
| **FastAPI** | High‑performance async Python web framework |
| **SQLAlchemy** | ORM for database models & queries |
| **Pydantic** | Request/response validation & serialization |
| **JWT (python‑jose)** | Token‑based authentication |
| **Passlib / bcrypt** | Secure password hashing |
| **Python 3.14** | Core backend language |

### 🗄️ Database
| Technology | Purpose |
| :--- | :--- |
| **PostgreSQL** | Primary relational database |

### 🤖 AI
| Technology | Purpose |
| :--- | :--- |
| **Google Gemini API** | LLM powering the AI Financial Advisor |

### 🧰 Development Tools
`VS Code` · `Git` · `GitHub` · `Postman` · `pgAdmin`

---

## 🏗️ Project Architecture

FinPilot AI follows a clean, layered architecture with a clear separation of concerns from the UI down to the database and AI layer.

```
┌─────────────────────────────┐
│        React Frontend        │   Pages, components, protected routes
└──────────────┬──────────────┘
               ↓
┌─────────────────────────────┐
│     Axios Service Layer      │   Centralized API calls + JWT interceptor
└──────────────┬──────────────┘
               ↓
┌─────────────────────────────┐
│       FastAPI REST API       │   Routers, auth dependencies, validation
└──────────────┬──────────────┘
               ↓
┌─────────────────────────────┐
│        SQLAlchemy ORM        │   Models & queries
└──────────────┬──────────────┘
               ↓
┌─────────────────────────────┐
│     PostgreSQL Database      │   Persistent storage
└──────────────┬──────────────┘
               ↓
┌─────────────────────────────┐
│   Google Gemini API (AI)     │   Personalized financial insights
└─────────────────────────────┘
```

**Request lifecycle:** A React page calls an Axios service function → the JWT is attached automatically → FastAPI validates the token and request body (Pydantic) → business logic runs → SQLAlchemy reads/writes PostgreSQL → for AI routes, the user's aggregated financial data is sent to Google Gemini and the response is returned to the UI.

---

## 📂 Folder Structure

```
Finance Advisor/
│
├── Backend/
│   ├── app/
│   │   ├── routers/          # Route handlers (auth, income, expense, budget, goal, dashboard, ai)
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # Business/AI logic (Gemini integration, OTP)
│   │   ├── auth/             # JWT handling, hashing & auth dependencies
│   │   ├── config.py         # Typed settings loaded from .env
│   │   ├── database.py       # Engine, session factory & Base
│   │   └── main.py           # FastAPI app entry point & router registration
│   └── requirements.txt
│
├── Frontend/
│   ├── public/               # Static assets (favicon, etc.)
│   ├── src/
│   │   ├── components/        # Reusable UI (Layout, PageHeader, AuthBranding)
│   │   ├── context/           # Auth context & useAuth hook
│   │   ├── pages/             # Dashboard, Income, Expense, Budget, Goals, Analytics, AIChat, Profile
│   │   ├── services/          # Axios instance & per‑feature API services
│   │   ├── styles/            # Theme & feature CSS
│   │   └── App.jsx            # Routes & app shell
│   ├── package.json
│   └── vite.config.js
│
├── README.md
├── LICENSE
└── .gitignore
```

---

## ⚙️ Installation Guide

### ✅ Prerequisites
- **Python 3.11+** (developed on 3.14)
- **Node.js 18+** and npm
- **PostgreSQL** running locally
- A **Google Gemini API key** ([get one here](https://aistudio.google.com/app/apikey))

---

### 🔧 Backend Setup

```bash
# 1. Navigate to the backend
cd Backend

# 2. Create a virtual environment
python -m venv venv

# 3. Activate it
#    Windows (PowerShell)
venv\Scripts\activate
#    macOS / Linux
source venv/bin/activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Configure environment variables
#    Create a .env file in Backend/ (see the Environment Variables section)

# 6. Run the FastAPI server
uvicorn app.main:app --reload
```

📍 The API runs at **http://127.0.0.1:8000**
📖 Interactive API docs (Swagger UI) at **http://127.0.0.1:8000/docs**

---

### 🎨 Frontend Setup

```bash
# 1. Navigate to the frontend
cd Frontend

# 2. Install dependencies
npm install

# 3. Start the Vite dev server
npm run dev
```

📍 The app runs at **http://localhost:5173**

---

## 🔐 Environment Variables

Create a `.env` file inside the **`Backend/`** directory:

```env
# --- PostgreSQL ---
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=finpilot
DATABASE_USER=postgres
DATABASE_PASSWORD=your_password

# --- JWT / Security ---
SECRET_KEY=your_super_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# --- AI ---
GEMINI_API_KEY=your_google_gemini_api_key
```

> 💡 The app assembles `DATABASE_URL` from the parts above. If you prefer a single connection string, you can also express it as:
> `DATABASE_URL=postgresql://postgres:your_password@localhost:5432/finpilot`

> ⚠️ **Never commit your `.env` file.** It is already covered by `.gitignore`.

---

## 🔗 API Endpoints

> Base URL: `http://127.0.0.1:8000` — all protected routes require an `Authorization: Bearer <token>` header.

### 🔐 Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Log in & receive a JWT |
| `GET` | `/auth/me` | Get the current user's profile |
| `PATCH` | `/auth/me` | Update profile (email/phone changes trigger OTP) |
| `POST` | `/auth/me/verify-otp` | Confirm a sensitive change with an OTP |
| `PATCH` | `/auth/me/avatar` | Update the profile picture |

### 💵 Income
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/income` | List all income entries |
| `POST` | `/income` | Create an income entry |
| `PUT` | `/income/{id}` | Update an income entry |
| `DELETE` | `/income/{id}` | Delete an income entry |

### 🧾 Expense
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/expense` | List all expense entries |
| `POST` | `/expense` | Create an expense entry |
| `PUT` | `/expense/{id}` | Update an expense entry |
| `DELETE` | `/expense/{id}` | Delete an expense entry |

### 🎯 Budget
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/budget` | List budgets (with live spend vs. limit) |
| `POST` | `/budget` | Create a budget |
| `PUT` | `/budget/{id}` | Update a budget |
| `DELETE` | `/budget/{id}` | Delete a budget |

### 🏆 Goals
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/goals` | List all financial goals |
| `POST` | `/goals` | Create a goal |
| `GET` | `/goals/{id}/progress` | Get computed progress for a goal |
| `GET` | `/goals/summary` | Aggregate goal statistics |
| `PUT` | `/goals/{id}` | Update a goal |
| `DELETE` | `/goals/{id}` | Delete a goal |

### 📊 Dashboard
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/dashboard/summary` | Total income, expense & balance |
| `GET` | `/dashboard/monthly-summary` | Current‑month income/expense/balance |
| `GET` | `/dashboard/recent-transactions` | 10 most recent transactions |
| `GET` | `/dashboard/category-breakdown` | Expense totals grouped by category |
| `GET` | `/dashboard/income-vs-expense` | Per‑month income vs. expense totals |

### 🤖 AI (Google Gemini)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/ai/chat` | Chat with the AI financial advisor |
| `GET` | `/ai/financial-health` | AI‑generated financial health summary |
| `GET` | `/ai/spending-analysis` | AI analysis of spending patterns |
| `GET` | `/ai/savings-forecast` | Projected savings insights |
| `GET` | `/ai/budget-recommendation` | Personalized budget advice |
| `GET` | `/ai/goal-recommendation` | Goal planning guidance |
| `GET` | `/ai/tips` | Quick, tailored money tips |

### 📈 Analytics
The **Analytics** page has **no dedicated backend router** — by design, it **reuses the Dashboard endpoints** (`/dashboard/summary`, `/dashboard/income-vs-expense`, `/dashboard/category-breakdown`, `/dashboard/monthly-summary`) plus `/goals`. The frontend's `analyticsService.js` fetches this data and feeds it into **Recharts** to render the bar, pie, and line visualizations, keeping the API surface lean and avoiding duplicate aggregation logic.

---

## 📸 Screenshots

| Login Page | Dashboard |
| :---: | :---: |
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Income Page | Expense Page |
| :---: | :---: |
| ![Income](docs/screenshots/income.png) | ![Expense](docs/screenshots/expense.png) |

| Budget Page | Goals Page |
| :---: | :---: |
| ![Budget](docs/screenshots/budget.png) | ![Goals](docs/screenshots/goals.png) |

| Analytics | AI Advisor |
| :---: | :---: |
| ![Analytics](docs/screenshots/analytics.png) | ![AI Advisor](docs/screenshots/ai-advisor.png) |

---

## 🔮 Future Enhancements

- [ ] 🌙 **Dark Mode** — theme toggle across the app
- [ ] 📄 **PDF Reports** — downloadable monthly financial statements
- [ ] 📧 **Email Notifications** — budget alerts & goal reminders
- [ ] 📤 **CSV Export** — export transactions for external analysis
- [ ] 🏦 **Bank Integration** — auto‑import transactions via open banking APIs
- [ ] 💱 **Multi‑Currency Support** — track finances in multiple currencies
- [ ] 🔁 **Recurring Transactions** — automate repeating income & expenses
- [ ] 📱 **Mobile App** — native companion app (React Native / Flutter)

---

## 🎓 Learning Outcomes

Building FinPilot AI was an end‑to‑end, full‑stack engineering exercise. Key skills and concepts practiced:

- 🧩 **Full‑Stack Architecture** — designing a clean, layered system from React UI to PostgreSQL.
- 🔐 **Authentication & Security** — JWT auth, password hashing with bcrypt, protected routes, and OTP‑based verification.
- ⚡ **REST API Design** — building well‑structured, documented endpoints with **FastAPI** & Pydantic validation.
- 🗄️ **Relational Data Modeling** — schema design and queries/aggregations with **SQLAlchemy** & PostgreSQL.
- 🤖 **LLM Integration** — connecting a real product to the **Google Gemini API** and grounding responses in user data.
- 📊 **Data Visualization** — transforming raw records into meaningful charts with **Recharts**.
- ⚛️ **Modern React** — hooks, context‑based global state, routing, and a reusable service layer.
- 🎨 **UI/UX & Design Systems** — a consistent, responsive, theme‑driven interface.
- 🧠 **Business Logic** — budget spend tracking, goal progress calculation, and financial summaries.

---

## 👨‍💻 Author

<div align="center">

**Sudhanraja S**

🎓 *B.Tech — Artificial Intelligence and Data Science*

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/your-username)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/your-profile)

> 🔗 *Replace the placeholder links above with your actual GitHub and LinkedIn profile URLs.*

</div>

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

<div align="center">

---

⭐ **If you found this project helpful or interesting, please consider giving it a star!** ⭐

*Built with ❤️ and ☕ by Sudhanraja S*

</div>
