# NewAPI Monitor

[中文](./README.md)

NewAPI Monitor is a small read-only monitoring dashboard for [New API](https://github.com/Calcium-Ion/new-api). It shows subscription usage, plan summaries, customer subscription status, and risk alerts. The service runs independently as a Node.js/Express app, reads the New API PostgreSQL database directly, and does not modify New API containers or database schema.

## Features

- Password-protected web dashboard with signed HTTP-only session cookies
- KPI cards for active subscriptions, total quota, used quota, remaining quota, 24-hour usage, and 7-day usage
- Plan-level aggregation for customers, total quota, used quota, remaining quota, and usage rate
- Customer subscription table with up to 500 rows and client-side search
- Alerts for high usage and soon-to-expire subscriptions
- `/health` endpoint for Docker and external health checks
- Docker Compose deployment, joining `new-api_new-api-network` by default

## Tech Stack

- Node.js 20
- Express
- PostgreSQL `pg`
- Vanilla HTML/CSS/JavaScript
- Docker / Docker Compose
- Node.js built-in test runner

## Project Structure

```text
.
├── public/              # Dashboard frontend assets
├── src/                 # Express app, database queries, formatting helpers
├── test/                # Automated tests
├── docs/plans/          # Design and implementation notes
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## Environment Variables

Copy `.env.example` to `.env` and adjust it for your deployment:

```env
PORT=8321
DATABASE_URL=postgres://root:password@new-api-postgres:5432/new-api
MONITOR_PASSWORD=change-me
SESSION_SECRET=change-me-to-a-long-random-value
```

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | HTTP port, defaults to `8321` |
| `DATABASE_URL` | Yes | New API PostgreSQL connection string |
| `MONITOR_PASSWORD` | Yes | Admin password for the dashboard |
| `SESSION_SECRET` | Yes | Long random string used to sign session cookies |

For production, a read-only PostgreSQL user with only the required `SELECT` permissions is recommended.

## Local Development

```bash
npm install
cp .env.example .env
npm start
```

After startup:

- Dashboard: `http://127.0.0.1:8321`
- Health check: `http://127.0.0.1:8321/health`

## Docker Deployment

The default `docker-compose.yml` attaches the service to the external Docker network `new-api_new-api-network`, so PostgreSQL can be reached through the `new-api-postgres` hostname.

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:8321/health
```

If your New API Compose network uses a different name, update `networks.newapi_network.name` in `docker-compose.yml`.

## Data Sources

The dashboard currently reads these New API tables:

- `user_subscriptions`: subscription status, quota, usage, start time, expiration time, and reset time
- `subscription_plans`: plan names and plan-level aggregation
- `users`: username, email, group, and deletion status
- `logs`: 24-hour and 7-day quota usage

All queries run inside a `begin read only` transaction. The code does not select sensitive columns such as user passwords, access tokens, or API keys.

## Testing

```bash
npm test
```

The tests cover:

- Login authentication and session cookies
- Dashboard API access control
- SQL result normalization
- Quota and time formatting
- Manual dashboard refresh wiring

## Security Notes

- Do not commit `.env`, real database credentials, monitor passwords, or session secrets
- Add HTTPS and firewall rules before exposing the dashboard publicly
- Use strong random values for `MONITOR_PASSWORD` and `SESSION_SECRET`
- Create a dedicated read-only database user for production when possible

## License

MIT
