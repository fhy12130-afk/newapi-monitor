import { pool as defaultPool } from './db.js';
import { percentage, toNumber } from './format.js';

function normalizeKpis(row) {
  const totalQuota = toNumber(row.total_quota);
  const usedQuota = toNumber(row.used_quota);
  return {
    activeSubscriptions: toNumber(row.active_subscriptions),
    totalQuota,
    usedQuota,
    remainingQuota: Math.max(totalQuota - usedQuota, 0),
    usagePercent: percentage(usedQuota, totalQuota),
    quota24h: toNumber(row.quota_24h),
    quota7d: toNumber(row.quota_7d)
  };
}

function normalizePlan(row) {
  const totalQuota = toNumber(row.total_quota);
  const usedQuota = toNumber(row.used_quota);
  return {
    id: toNumber(row.id),
    title: row.title || '(no plan)',
    activeCustomers: toNumber(row.active_customers),
    totalQuota,
    usedQuota,
    remainingQuota: Math.max(totalQuota - usedQuota, 0),
    usagePercent: percentage(usedQuota, totalQuota)
  };
}

function normalizeSubscription(row) {
  const amountTotal = toNumber(row.amount_total);
  const amountUsed = toNumber(row.amount_used);
  return {
    id: toNumber(row.id),
    username: row.username || '',
    email: row.email || '',
    userGroup: row.user_group || '',
    planTitle: row.plan_title || '(no plan)',
    status: row.status || '',
    amountTotal,
    amountUsed,
    remainingQuota: Math.max(amountTotal - amountUsed, 0),
    usagePercent: percentage(amountUsed, amountTotal),
    startTime: toNumber(row.start_time),
    endTime: toNumber(row.end_time),
    nextResetTime: toNumber(row.next_reset_time)
  };
}

function normalizeAlert(row) {
  const amountTotal = toNumber(row.amount_total);
  const amountUsed = toNumber(row.amount_used);
  return {
    id: toNumber(row.id),
    username: row.username || '',
    planTitle: row.plan_title || '(no plan)',
    status: row.status || '',
    amountTotal,
    amountUsed,
    usagePercent: percentage(amountUsed, amountTotal),
    endTime: toNumber(row.end_time)
  };
}

export async function buildDashboardData(pool) {
  const client = await pool.connect();
  try {
    await client.query('begin read only');
    const kpis = await client.query(`
      select
        count(*) filter (where us.status = 'active')::int as active_subscriptions,
        coalesce(sum(us.amount_total) filter (where us.status = 'active'), 0)::bigint as total_quota,
        coalesce(sum(us.amount_used) filter (where us.status = 'active'), 0)::bigint as used_quota,
        coalesce((select sum(quota) from logs where created_at >= extract(epoch from now())::bigint - 86400), 0)::bigint as quota_24h,
        coalesce((select sum(quota) from logs where created_at >= extract(epoch from now())::bigint - 604800), 0)::bigint as quota_7d
      from user_subscriptions us
    `);
    const plans = await client.query(`
      select
        sp.id,
        coalesce(sp.title, '(no plan)') as title,
        count(*) filter (where us.status = 'active')::int as active_customers,
        coalesce(sum(us.amount_total) filter (where us.status = 'active'), 0)::bigint as total_quota,
        coalesce(sum(us.amount_used) filter (where us.status = 'active'), 0)::bigint as used_quota
      from subscription_plans sp
      left join user_subscriptions us on us.plan_id = sp.id
      group by sp.id, sp.title, sp.sort_order
      order by active_customers desc, sp.sort_order asc, sp.id asc
    `);
    const subscriptions = await client.query(`
      select
        us.id,
        us.status,
        us.amount_total,
        us.amount_used,
        us.start_time,
        us.end_time,
        us.next_reset_time,
        u.username,
        u.email,
        u.group as user_group,
        sp.title as plan_title
      from user_subscriptions us
      join users u on u.id = us.user_id
      left join subscription_plans sp on sp.id = us.plan_id
      where u.deleted_at is null
      order by us.status = 'active' desc,
        (case when us.amount_total > 0 then us.amount_used::numeric / us.amount_total else 0 end) desc,
        us.end_time asc
      limit 500
    `);
    const alerts = await client.query(`
      select
        us.id,
        us.status,
        us.amount_total,
        us.amount_used,
        us.end_time,
        u.username,
        sp.title as plan_title
      from user_subscriptions us
      join users u on u.id = us.user_id
      left join subscription_plans sp on sp.id = us.plan_id
      where u.deleted_at is null
        and us.status = 'active'
        and (
          (us.amount_total > 0 and us.amount_used::numeric / us.amount_total >= 0.8)
          or (us.end_time between extract(epoch from now())::bigint and extract(epoch from now())::bigint + 259200)
        )
      order by (case when us.amount_total > 0 then us.amount_used::numeric / us.amount_total else 0 end) desc,
        us.end_time asc
      limit 100
    `);
    await client.query('commit');
    return {
      kpis: normalizeKpis(kpis.rows[0] || {}),
      plans: plans.rows.map(normalizePlan),
      subscriptions: subscriptions.rows.map(normalizeSubscription),
      alerts: alerts.rows.map(normalizeAlert)
    };
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function getDashboardData() {
  return buildDashboardData(defaultPool);
}
