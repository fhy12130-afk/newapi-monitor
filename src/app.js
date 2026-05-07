import crypto from 'crypto';
import cookieParser from 'cookie-parser';
import express from 'express';
import { getDashboardData as defaultGetDashboardData } from './queries.js';
import { formatQuota, formatTime } from './format.js';

function timingSafeEqualText(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function page(title, body) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="stylesheet" href="/styles.css"></head><body>${body}</body></html>`;
}

function renderLogin(error = '') {
  return page('NewAPI Monitor Login', `<main class="login-shell"><section class="login-card"><p class="eyebrow">NewAPI Monitor</p><h1>订阅套餐监控</h1><p class="muted">输入管理密码查看客户套餐用量。</p>${error ? `<div class="error">${error}</div>` : ''}<form method="post" action="/login"><input type="password" name="password" placeholder="管理密码" autofocus required><button type="submit">登录</button></form></section></main>`);
}

function renderDashboard() {
  return page('NewAPI Monitor', `<header class="topbar"><div><p class="eyebrow">Japan ECS · New API</p><h1>订阅套餐用量监控</h1></div><div class="top-actions"><button id="refresh-button" class="ghost" type="button">手动刷新</button><form method="post" action="/logout"><button class="ghost" type="submit">退出</button></form></div></header><main class="dashboard"><section id="status" class="notice">正在加载数据...</section><section class="cards" id="cards"></section><section class="panel"><div class="panel-title"><h2>风险提醒</h2><span>高用量 / 即将到期</span></div><div id="alerts"></div></section><section class="panel"><div class="panel-title"><h2>套餐汇总</h2><span>按套餐聚合活跃订阅</span></div><div class="table-wrap"><table><thead><tr><th>套餐</th><th>客户数</th><th>总额度</th><th>已用</th><th>剩余</th><th>使用率</th></tr></thead><tbody id="plans"></tbody></table></div></section><section class="panel"><div class="panel-title"><h2>客户订阅</h2><span>最多显示 500 条</span></div><input id="filter" class="filter" placeholder="搜索用户名、邮箱、套餐"><div class="table-wrap"><table><thead><tr><th>客户</th><th>邮箱</th><th>套餐</th><th>状态</th><th>已用 / 总量</th><th>使用率</th><th>开始</th><th>到期</th><th>下次重置</th></tr></thead><tbody id="subscriptions"></tbody></table></div></section></main><script src="/dashboard.js"></script>`);
}

export function createApp(options = {}) {
  const monitorPassword = options.monitorPassword ?? process.env.MONITOR_PASSWORD;
  const sessionSecret = options.sessionSecret ?? process.env.SESSION_SECRET;
  const getDashboardData = options.getDashboardData ?? defaultGetDashboardData;
  if (!monitorPassword || !sessionSecret) {
    throw new Error('MONITOR_PASSWORD and SESSION_SECRET are required');
  }

  const app = express();
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser(sessionSecret));
  app.use(express.static('public'));

  function isAuthenticated(req) {
    return req.signedCookies.monitor_session === 'authenticated';
  }

  function requireAuth(req, res, next) {
    if (isAuthenticated(req)) return next();
    return res.redirect('/login');
  }

  app.locals.formatQuota = formatQuota;
  app.locals.formatTime = formatTime;

  app.get('/health', (_req, res) => {
    res.type('text/plain').send('ok');
  });

  app.get('/login', (_req, res) => {
    res.type('html').send(renderLogin());
  });

  app.post('/login', (req, res) => {
    const password = String(req.body.password || '');
    if (!timingSafeEqualText(password, monitorPassword)) {
      res.status(401).type('html').send(renderLogin('密码不正确'));
      return;
    }
    res.cookie('monitor_session', 'authenticated', {
      httpOnly: true,
      sameSite: 'lax',
      signed: true,
      maxAge: 12 * 60 * 60 * 1000
    });
    res.redirect('/');
  });

  app.post('/logout', (_req, res) => {
    res.clearCookie('monitor_session');
    res.redirect('/login');
  });

  app.get('/', requireAuth, (_req, res) => {
    res.type('html').send(renderDashboard());
  });

  app.get('/api/dashboard', requireAuth, async (_req, res, next) => {
    try {
      res.json(await getDashboardData());
    } catch (error) {
      next(error);
    }
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
