const quotaFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const numberFormatter = new Intl.NumberFormat('zh-CN');

function quota(value) {
  return quotaFormatter.format(Number(value || 0) / 500000);
}

function number(value) {
  return numberFormatter.format(Number(value || 0));
}

function time(value) {
  const seconds = Number(value || 0);
  if (!seconds) return '-';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(seconds * 1000));
}

function pct(value) {
  return `${Number(value || 0).toFixed(2)}%`;
}

function statusClass(value) {
  if (value === 'active') return 'badge ok';
  if (value === 'expired') return 'badge warn';
  return 'badge neutral';
}

function bar(percent) {
  const safe = Math.max(0, Math.min(Number(percent || 0), 100));
  const tone = safe >= 90 ? 'danger' : safe >= 80 ? 'warn' : 'ok';
  return `<div class="bar"><span class="${tone}" style="width:${safe}%"></span></div>`;
}

function renderCards(kpis) {
  const cards = [
    ['活跃订阅', number(kpis.activeSubscriptions), '当前 active 状态客户'],
    ['总额度', quota(kpis.totalQuota), '活跃套餐合计'],
    ['已用额度', quota(kpis.usedQuota), `使用率 ${pct(kpis.usagePercent)}`],
    ['剩余额度', quota(kpis.remainingQuota), '活跃套餐剩余'],
    ['今日消耗', quota(kpis.quota24h), '最近 24 小时'],
    ['7 日消耗', quota(kpis.quota7d), '最近 7 天']
  ];
  document.querySelector('#cards').innerHTML = cards.map(([label, value, hint]) => `<article class="card"><span>${label}</span><strong>${value}</strong><em>${hint}</em></article>`).join('');
}

function renderPlans(plans) {
  document.querySelector('#plans').innerHTML = plans.map((plan) => `<tr><td>${plan.title}</td><td>${number(plan.activeCustomers)}</td><td>${quota(plan.totalQuota)}</td><td>${quota(plan.usedQuota)}</td><td>${quota(plan.remainingQuota)}</td><td>${bar(plan.usagePercent)}<small>${pct(plan.usagePercent)}</small></td></tr>`).join('');
}

function subscriptionRow(item) {
  return `<tr data-search="${[item.username, item.email, item.planTitle, item.status].join(' ').toLowerCase()}"><td>${item.username}</td><td>${item.email || '-'}</td><td>${item.planTitle}</td><td><span class="${statusClass(item.status)}">${item.status}</span></td><td>${quota(item.amountUsed)} / ${quota(item.amountTotal)}</td><td>${bar(item.usagePercent)}<small>${pct(item.usagePercent)}</small></td><td>${time(item.startTime)}</td><td>${time(item.endTime)}</td><td>${time(item.nextResetTime)}</td></tr>`;
}

function renderSubscriptions(subscriptions) {
  const body = document.querySelector('#subscriptions');
  body.innerHTML = subscriptions.map(subscriptionRow).join('');
  document.querySelector('#filter').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLowerCase();
    for (const row of body.querySelectorAll('tr')) {
      row.hidden = query && !row.dataset.search.includes(query);
    }
  });
}

function renderAlerts(alerts) {
  const target = document.querySelector('#alerts');
  if (!alerts.length) {
    target.innerHTML = '<div class="empty">暂无高风险订阅</div>';
    return;
  }
  target.innerHTML = `<div class="alerts">${alerts.map((item) => `<article><strong>${item.username}</strong><span>${item.planTitle}</span><em>使用率 ${pct(item.usagePercent)} · 到期 ${time(item.endTime)}</em></article>`).join('')}</div>`;
}

async function load() {
  const status = document.querySelector('#status');
  const refreshButton = document.querySelector('#refresh-button');
  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.textContent = '刷新中...';
  }
  try {
    const response = await fetch('/api/dashboard');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    renderCards(data.kpis);
    renderPlans(data.plans);
    renderSubscriptions(data.subscriptions);
    renderAlerts(data.alerts);
    status.textContent = `已加载 ${data.subscriptions.length} 条订阅记录。上次刷新：${new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date())}`;
    status.className = 'notice ok';
  } catch (error) {
    status.textContent = `加载失败：${error.message}`;
    status.className = 'notice error';
  } finally {
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.textContent = '手动刷新';
    }
  }
}

document.querySelector('#refresh-button')?.addEventListener('click', load);
load();
