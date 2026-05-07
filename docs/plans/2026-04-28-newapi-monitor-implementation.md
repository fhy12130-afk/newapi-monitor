# NewAPI Monitor Implementation Plan

**Goal:** Build and deploy a standalone password-protected New API subscription usage monitor on Japan ECS port 8321.

**Architecture:** Create a separate Dockerized Node.js/Express app under `/opt/newapi-monitor` that connects read-only to the existing New API PostgreSQL database. The app serves a login page, dashboard HTML, JSON data endpoints, and a health endpoint without modifying the New API containers or database schema.

**Tech Stack:** Node.js 20, Express, `pg`, Docker Compose, PostgreSQL SQL queries, vanilla HTML/CSS/JS.

---

### Task 1: Project Skeleton and Health Endpoint

Create the Node.js project, Docker setup, and `/health` endpoint.

### Task 2: Password Login

Add password authentication using signed HTTP-only cookies.

### Task 3: Read-Only Database Queries

Add PostgreSQL query helpers for subscription KPIs, plan summary, customer table, and alerts.

### Task 4: Dashboard UI

Add the first web dashboard with cards, tables, alerts, formatting, and responsive layout.

### Task 5: Local and Server Verification

Run automated tests locally, build Docker image, deploy to `/opt/newapi-monitor`, and verify port `8321`.
