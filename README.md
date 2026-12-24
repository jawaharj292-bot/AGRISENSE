# AGRISENSE — AI-Powered Smart Agriculture Assistant

AGRISENSE is a full-stack smart agriculture platform built with a **Java 27 / Spring Boot 4.2.1** backend, a **React + Vite + Tailwind CSS** frontend, and **MySQL 8**, structured for independent local development and multi-service cloud deployment on **Railway**.

> **Status:** Initial project foundation & Railway deployment architecture prepared. Application domain modules (entities, Flyway migrations, JWT auth endpoints, and AI features) are ready to be added incrementally.

---

## Features

- Clean monorepo layout separating `backend/` and `frontend/`
- **Spring Boot 4.2.1** on **Java 27** with Spring WebMVC, Spring Data JPA, Spring Security, Validation, and Actuator
- Stateless REST security configuration with environment-driven `CORS_ALLOWED_ORIGINS` and public `/actuator/health` probe
- Dual-environment MySQL configuration (local defaults + Railway MySQL private networking reference variables)
- H2 in-memory test profile so Maven tests execute without requiring a live MySQL instance
- React 19 + Vite 6 + Tailwind CSS 4 + Axios + React Router frontend scaffold
- Centralized Axios API client (`VITE_API_BASE_URL`) with token header injection and error handling
- Production multi-stage Dockerfiles for both backend (`eclipse-temurin:27`) and frontend (`node:22-alpine` → `nginx:1.27-alpine`)
- Railway configuration (`railway.json`) with health checks for both services

---

## Architecture

```text
                        ┌───────────────────────────────┐
                        │     AGRISENSE-FRONTEND        │
                        │  React + Vite + Tailwind CSS  │
                        │     Served via Nginx          │
                        └───────────────┬───────────────┘
                                        │ HTTPS (VITE_API_BASE_URL)
                                        ▼
                        ┌───────────────────────────────┐
                        │      AGRISENSE-BACKEND        │
                        │  Spring Boot 4.2.1 (Java 27)  │
                        │  Security + JPA + Actuator    │
                        └───────────────┬───────────────┘
                                        │ Railway Private Network (MYSQLHOST:MYSQLPORT)
                                        ▼
                        ┌───────────────────────────────┐
                        │       AGRISENSE-MYSQL         │
                        │    Railway Managed MySQL 8    │
                        │      Persistent Volume        │
                        └───────────────────────────────┘
```

### Repository Structure

```text
AGRISENSE/
├── backend/                 # Spring Boot 4.2.1 (Java 27, Maven Wrapper)
│   ├── Dockerfile
│   ├── railway.json
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/com/example/AGRISENSE/
│       │   ├── AgrisenseApplication.java
│       │   └── config/SecurityConfig.java
│       ├── main/resources/
│       │   ├── application.properties
│       │   ├── application-prod.properties
│       │   ├── static/
│       │   └── templates/
│       └── test/
│           ├── java/com/example/AGRISENSE/AgrisenseApplicationTests.java
│           └── resources/application.properties
├── frontend/                # React + Vite + Tailwind CSS + Axios
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── railway.json
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/axiosClient.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── .env.example
├── .gitignore
└── README.md
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Java 27, Spring Boot 4.2.1, Spring WebMVC, Spring Data JPA, Spring Security, Bean Validation, Spring Boot Actuator, Maven Wrapper 3.10.2, Lombok |
| **Database** | MySQL 8 (production & local), H2 (test scope only) |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, Axios, React Router 7 |
| **Deployment** | Docker, Nginx 1.27, GitHub, Railway |

---

## Prerequisites

- **Java JDK 27**
- **Node.js 20+** and **npm**
- **MySQL 8** (for running the backend locally against a real database)
- **Git**

---

## Local Development Setup

### 1. Backend (`backend/`)

```bash
cd backend
```

Create a local MySQL database named `agrisense` (or set `SPRING_DATASOURCE_*` / `MYSQL*` environment variables):

```sql
CREATE DATABASE agrisense;
```

Run tests (uses H2 in-memory DB, no MySQL required):

```powershell
# Windows PowerShell
.\mvnw.cmd test
```

```bash
# macOS / Linux
./mvnw test
```

Start the backend locally:

```powershell
# Windows PowerShell (set your local MySQL password via env var)
$env:MYSQLPASSWORD="your_local_mysql_password"
.\mvnw.cmd spring-boot:run
```

Verify health endpoint:

```text
GET http://localhost:8080/actuator/health
```

### 2. Frontend (`frontend/`)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:5173`. The status card will query `http://localhost:8080/actuator/health`.

Production build check:

```bash
cd frontend
npm run build
```

---

## Railway Deployment Guide

Deploy three separate services inside one Railway project:

1. **AGRISENSE-MYSQL** — Railway managed MySQL database
2. **AGRISENSE-BACKEND** — Root directory: `backend`
3. **AGRISENSE-FRONTEND** — Root directory: `frontend`

### Backend Environment Variables (`AGRISENSE-BACKEND`)

Set in Railway → Backend Service → **Variables**:

| Variable | Value |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `MYSQLHOST` | `${{MySQL.MYSQLHOST}}` |
| `MYSQLPORT` | `${{MySQL.MYSQLPORT}}` |
| `MYSQLDATABASE` | `${{MySQL.MYSQLDATABASE}}` |
| `MYSQLUSER` | `${{MySQL.MYSQLUSER}}` |
| `MYSQLPASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
| `JWT_SECRET` | `<strong-random-secret>` |
| `CORS_ALLOWED_ORIGINS` | `https://<your-frontend-domain>.up.railway.app` |
| `JPA_DDL_AUTO` | `validate` |

*(Replace `MySQL` with the exact name of your MySQL service in Railway. Do not set `PORT` manually — Railway injects it automatically.)*

### Frontend Environment Variables (`AGRISENSE-FRONTEND`)

Set in Railway → Frontend Service → **Variables** (used at build time by Vite):

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<your-backend-domain>.up.railway.app` |

*(Trigger a redeploy of the frontend after updating `VITE_API_BASE_URL` because Vite embeds it during `npm run build`.)*

---

## Screenshots

> Add screenshots here as application screens are built.

| View | Preview |
| --- | --- |
| Dashboard | _Placeholder — add screenshot_ |
| Crop Health Analysis | _Placeholder — add screenshot_ |
| Login / Register | _Placeholder — add screenshot_ |

---

## Security Notes

- Never commit `.env` files, passwords, API keys, or `JWT_SECRET` values.
- Production uses `spring.jpa.hibernate.ddl-auto=validate` (never `create-drop`).
- Spring Boot Actuator exposes only `/actuator/health` in the `prod` profile with `show-details=never`.
- CORS origins are explicitly configured via `CORS_ALLOWED_ORIGINS`.
