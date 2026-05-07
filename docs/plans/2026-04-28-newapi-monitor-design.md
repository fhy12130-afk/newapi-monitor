# NewAPI Monitor Design

## Goal

Build a standalone, read-only monitoring webpage for the existing New API deployment on Japan ECS. The first release focuses on subscription package usage for customers and listens publicly on port 8321 with password protection.

## Scope

- Deploy a separate `newapi-monitor` service instead of modifying `new-api`.
- Read subscription and usage data from the existing PostgreSQL database.
- Do not write to the New API database.
- Do not expose API keys, token strings, password hashes, or secrets.
- Show an initial dashboard that can be expanded later.

## Architecture

The monitor runs as its own Docker Compose project under `/opt/newapi-monitor`. It joins the existing Docker network used by `new-api-postgres`, connects to PostgreSQL with the New API database credentials, and serves one password-protected web application on `0.0.0.0:8321`.

The app is a small Node.js/Express service with server-rendered HTML and JSON endpoints. It queries New API tables directly:

- `user_subscriptions` for active subscription usage and reset windows.
- `subscription_plans` for package names, quota totals, prices, and reset periods.
- `users` for usernames, emails, groups, and account status.
- `logs` or `quota_data` for daily and 7-day consumption summaries.

## First Page

The dashboard contains:

- KPI cards: active subscriptions, total subscribed quota, total used quota, average usage rate, today usage, 7-day usage.
- Plan summary table: plan name, active customers, total quota, used quota, remaining quota, usage percentage.
- Customer subscription table: username, email, plan, status, used/total quota, percent used, start time, end time, next reset time.
- Alerts: usage over 80%, expiring within 3 days, expired subscriptions with recent usage.

## Security

- Require `MONITOR_PASSWORD` for all pages and API endpoints.
- Use an HTTP-only session cookie signed with `SESSION_SECRET`.
- Redact sensitive fields and never select `users.password`, `users.access_token`, `tokens.key`, or other secret columns.
- Prefer a read-only PostgreSQL user in a later hardening pass. First release may reuse the existing database connection if creating a new DB role is deferred.

## Deployment

- Create `/opt/newapi-monitor`.
- Add app source, Dockerfile, and docker-compose.yml.
- Map `8321:8321`.
- Attach to the existing New API Docker network.
- Set environment variables in `.env`.
- Add health check: `GET /health`.

## Verification

- `docker compose up -d --build` starts the service.
- `curl http://127.0.0.1:8321/health` returns `ok`.
- `curl http://127.0.0.1:8321/` returns login page before authentication.
- Browser login succeeds with `MONITOR_PASSWORD`.
- Dashboard numbers match direct read-only SQL samples.
