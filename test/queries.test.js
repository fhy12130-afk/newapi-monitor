import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDashboardData } from '../src/queries.js';

test('buildDashboardData normalizes database rows for dashboard', async () => {
  const calls = [];
  const client = {
    query: async (sql) => {
      calls.push(sql);
      if (sql === 'begin read only' || sql === 'commit') return { rows: [] };
      if (sql.includes('active_subscriptions')) {
        return { rows: [{ active_subscriptions: 2, total_quota: '1000', used_quota: '450', quota_24h: '100', quota_7d: '300' }] };
      }
      if (sql.includes('active_customers')) {
        return { rows: [{ id: 1, title: 'Plan A', active_customers: 2, total_quota: '1000', used_quota: '450' }] };
      }
      if (sql.includes('limit 500')) {
        return { rows: [{ id: 9, username: 'alice', email: 'a@example.com', plan_title: 'Plan A', status: 'active', amount_total: '1000', amount_used: '450', start_time: 1, end_time: 2, next_reset_time: 3, user_group: 'default' }] };
      }
      if (sql.includes('limit 100')) {
        return { rows: [{ id: 9, username: 'alice', plan_title: 'Plan A', status: 'active', amount_total: '1000', amount_used: '900', end_time: 2 }] };
      }
      throw new Error(`unexpected query: ${sql}`);
    },
    release: () => {}
  };
  const pool = { connect: async () => client };
  const data = await buildDashboardData(pool);
  assert.equal(data.kpis.activeSubscriptions, 2);
  assert.equal(data.kpis.usagePercent, 45);
  assert.equal(data.plans[0].remainingQuota, 550);
  assert.equal(data.subscriptions[0].usagePercent, 45);
  assert.equal(data.alerts[0].usagePercent, 90);
  assert.equal(calls[0], 'begin read only');
  assert.equal(calls.at(-1), 'commit');
});
