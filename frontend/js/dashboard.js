// js/dashboard.js
// Loads GET /api/dashboard and fills the summary cards, chart,
// budget alerts, recent transactions and monthly summary table.

if (requireAuth()) {
  initLayout('dashboard', 'Dashboard', 'Your financial overview');

  const monthPicker = document.getElementById('monthPicker');
  monthPicker.value = currentMonthLocal();
  monthPicker.max = currentMonthLocal();

  let trendChart = null; // Chart.js instance (kept so we can destroy/redraw it)
  let lastData = null;

  if (sessionStorage.getItem('welcome')) {
    sessionStorage.removeItem('welcome');
    showToast('Welcome! Start by adding your first transaction.');
  }

  async function loadDashboard() {
    try {
      const month = monthPicker.value || currentMonthLocal();
      const data = await apiRequest(`/dashboard?month=${month}`);
      lastData = data;
      renderStats(data);
      renderTrendChart(data.monthlySummary);
      renderBudgetAlerts(data.budgetAlerts);
      renderRecent(data.recentTransactions);
      renderSummaryTable(data.monthlySummary);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderStats(data) {
    const s = data.monthStats;
    const label = monthLabel(data.month);
    document.getElementById('statBalance').textContent = formatCurrency(data.balance);
    document.getElementById('statIncome').textContent = formatCurrency(s.income);
    document.getElementById('statExpense').textContent = formatCurrency(s.expense);
    document.getElementById('statSavings').textContent = formatCurrency(s.savings);
    document.getElementById('statMonthLabel1').textContent = label;
    document.getElementById('statCount').textContent = `${s.count} transaction(s) in ${label}`;
    document.getElementById('statSavingsRate').textContent =
      s.income > 0 ? `${s.savingsRate}% of income saved` : 'No income this month';
    document.getElementById('statSavings').className = `value ${s.savings < 0 ? 'text-expense' : ''}`;
  }

  function renderTrendChart(summary) {
    const hasData = summary.some((m) => m.income > 0 || m.expense > 0);
    document.getElementById('trendEmpty').classList.toggle('hidden', hasData);

    const t = chartTheme();
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(document.getElementById('trendChart'), {
      type: 'bar',
      data: {
        labels: summary.map((m) => monthLabel(m.month)),
        datasets: [
          { label: 'Income', data: summary.map((m) => m.income), backgroundColor: t.income, borderRadius: 4, maxBarThickness: 28 },
          { label: 'Expenses', data: summary.map((m) => m.expense), backgroundColor: t.expense, borderRadius: 4, maxBarThickness: 28 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: t.text, usePointStyle: true } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` } },
        },
        scales: {
          x: { ticks: { color: t.text }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: t.text, callback: (v) => '₹' + Number(v).toLocaleString('en-IN') }, grid: { color: t.grid } },
        },
      },
    });
  }

  function renderBudgetAlerts(alerts) {
    const box = document.getElementById('budgetAlerts');
    if (alerts.length === 0) {
      box.innerHTML = `<div class="alert alert-success"><i class="fa-solid fa-circle-check"></i>
        <div><strong>All good!</strong>No budget has reached 80% this month.</div></div>
        <p class="text-muted" style="font-size:.85rem">Tip: set budgets on the <a href="budgets.html">Budgets</a> page to get alerts.</p>`;
      return;
    }
    box.innerHTML = alerts
      .map((b) => {
        const exceeded = b.status === 'exceeded';
        return `<div class="alert ${exceeded ? 'alert-danger' : 'alert-warning'}">
          <i class="fa-solid ${exceeded ? 'fa-circle-exclamation' : 'fa-triangle-exclamation'}"></i>
          <div><strong>${escapeHtml(b.category)} budget ${exceeded ? 'exceeded' : 'almost used'}</strong>
          ${formatCurrency(b.spent)} of ${formatCurrency(b.limit)} spent (${b.percent}%)</div></div>`;
      })
      .join('');
  }

  function renderRecent(list) {
    const box = document.getElementById('recentList');
    if (list.length === 0) {
      box.innerHTML = `<div class="empty-state"><i class="fa-solid fa-receipt"></i>
        <p>No transactions yet.</p><button type="button" class="btn btn-primary btn-sm" id="emptyAddBtn"><i class="fa-solid fa-plus"></i> Add your first one</button></div>`;
      document.getElementById('emptyAddBtn').addEventListener('click', () => openTransactionForm(null, loadDashboard));
      return;
    }
    box.innerHTML = `<ul class="tx-list">${list
      .map(
        (tx) => `<li class="tx-item">
          <div class="tx-icon" style="color:${categoryColor(tx.category)}"><i class="fa-solid ${categoryIcon(tx.category)}"></i></div>
          <div class="tx-info"><div class="tx-title">${escapeHtml(tx.title)}</div>
            <div class="tx-meta">${escapeHtml(tx.category)} · ${formatDate(tx.date)} · ${escapeHtml(tx.paymentMethod)}</div></div>
          <div class="tx-amount ${tx.type === 'income' ? 'text-income' : 'text-expense'}">${tx.type === 'income' ? '+' : '−'}${formatCurrency(tx.amount)}</div>
        </li>`
      )
      .join('')}</ul>`;
  }

  function renderSummaryTable(summary) {
    // Newest month first in the table
    document.getElementById('summaryBody').innerHTML = [...summary]
      .reverse()
      .map(
        (m) => `<tr><td>${monthLabel(m.month)}</td>
          <td class="num text-income">${formatCurrency(m.income)}</td>
          <td class="num text-expense">${formatCurrency(m.expense)}</td>
          <td class="num" style="font-weight:600">${formatCurrency(m.savings)}</td></tr>`
      )
      .join('');
  }

  monthPicker.addEventListener('change', loadDashboard);
  document.getElementById('addTxBtn').addEventListener('click', () => openTransactionForm(null, loadDashboard));
  window.addEventListener('themechange', () => lastData && renderTrendChart(lastData.monthlySummary));

  loadDashboard();
}
