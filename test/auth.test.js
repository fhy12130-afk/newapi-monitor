import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('root redirects to login before authentication', async () => {
  const app = createApp({ monitorPassword: 'secret', sessionSecret: 'test-secret' });
  const response = await request(app).get('/');
  assert.equal(response.status, 302);
  assert.equal(response.headers.location, '/login');
});

test('login rejects wrong password', async () => {
  const app = createApp({ monitorPassword: 'secret', sessionSecret: 'test-secret' });
  const response = await request(app).post('/login').type('form').send({ password: 'bad' });
  assert.equal(response.status, 401);
});

test('login accepts correct password and allows dashboard api', async () => {
  const app = createApp({
    monitorPassword: 'secret',
    sessionSecret: 'test-secret',
    getDashboardData: async () => ({ kpis: {}, plans: [], subscriptions: [], alerts: [] })
  });
  const agent = request.agent(app);
  const login = await agent.post('/login').type('form').send({ password: 'secret' });
  assert.equal(login.status, 302);
  assert.equal(login.headers.location, '/');
  const response = await agent.get('/api/dashboard');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { kpis: {}, plans: [], subscriptions: [], alerts: [] });
});

test('dashboard includes manual refresh controls without automatic refresh copy', async () => {
  const app = createApp({ monitorPassword: 'secret', sessionSecret: 'test-secret' });
  const agent = request.agent(app);
  await agent.post('/login').type('form').send({ password: 'secret' });
  const response = await agent.get('/');
  assert.equal(response.status, 200);
  assert.match(response.text, /id="refresh-button"/);
  assert.match(response.text, /手动刷新/);
  assert.doesNotMatch(response.text, /自动刷新/);
  assert.doesNotMatch(response.text, /60 分钟/);
});
