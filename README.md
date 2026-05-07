# NewAPI Monitor

[English](./README.en.md)

NewAPI Monitor 是一个面向 [New API](https://github.com/Calcium-Ion/new-api) 的轻量级只读监控面板，用于查看订阅套餐用量、套餐汇总、客户订阅状态和高风险提醒。它以独立 Node.js/Express 服务运行，通过 PostgreSQL 直接读取 New API 数据库，不修改 New API 容器或数据库结构。

## 功能

- 密码保护的 Web 面板，使用签名 HTTP-only Cookie 保存登录状态
- 活跃订阅、总额度、已用额度、剩余额度、24 小时用量和 7 日用量 KPI
- 按套餐聚合的客户数、总额度、已用额度、剩余额度和使用率
- 最多 500 条客户订阅明细，支持按用户名、邮箱、套餐和状态搜索
- 高用量和即将到期订阅提醒
- `/health` 健康检查接口，便于 Docker 和外部监控探活
- Docker Compose 部署，默认加入 `new-api_new-api-network` 网络

## 技术栈

- Node.js 20
- Express
- PostgreSQL `pg`
- Vanilla HTML/CSS/JavaScript
- Docker / Docker Compose
- Node.js 内置测试框架

## 项目结构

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

## 环境变量

复制 `.env.example` 为 `.env`，并按你的部署环境修改：

```env
PORT=8321
DATABASE_URL=postgres://root:password@new-api-postgres:5432/new-api
MONITOR_PASSWORD=change-me
SESSION_SECRET=change-me-to-a-long-random-value
```

变量说明：

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `PORT` | 否 | 服务监听端口，默认 `8321` |
| `DATABASE_URL` | 是 | New API PostgreSQL 连接字符串 |
| `MONITOR_PASSWORD` | 是 | 登录监控面板的管理密码 |
| `SESSION_SECRET` | 是 | 签名会话 Cookie 的长随机字符串 |

生产环境建议使用只读 PostgreSQL 用户，只授予监控所需表的 `SELECT` 权限。

## 本地运行

```bash
npm install
cp .env.example .env
npm start
```

启动后访问：

- Dashboard: `http://127.0.0.1:8321`
- Health check: `http://127.0.0.1:8321/health`

## Docker 部署

默认的 `docker-compose.yml` 会把服务加入外部 Docker 网络 `new-api_new-api-network`，以便通过 `new-api-postgres` 主机名访问 PostgreSQL。

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:8321/health
```

如果你的 New API Compose 网络名称不同，请修改 `docker-compose.yml` 中的 `networks.newapi_network.name`。

## 数据来源

当前面板读取以下 New API 表：

- `user_subscriptions`: 订阅状态、额度、已用量、开始时间、到期时间和重置时间
- `subscription_plans`: 套餐名称和套餐聚合
- `users`: 用户名、邮箱、用户组和删除状态
- `logs`: 最近 24 小时和 7 日额度消耗

所有查询都在 `begin read only` 事务中执行。代码不会读取用户密码、访问令牌、API key 等敏感列。

## 测试

```bash
npm test
```

测试覆盖：

- 登录鉴权和会话 Cookie
- Dashboard API 访问控制
- SQL 查询结果归一化
- 额度和时间格式化
- 前端手动刷新逻辑

## 安全提示

- 不要提交 `.env`、真实数据库密码、管理密码或会话密钥
- 建议在公网访问前加 HTTPS 和防火墙规则
- 建议把 `MONITOR_PASSWORD` 和 `SESSION_SECRET` 设置为高强度随机值
- 建议为生产环境单独创建只读数据库用户

## 许可证

MIT
