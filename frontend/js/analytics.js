// js/analytics.js
// Draws 4 Chart.js charts using data from GET /api/analytics:
//   1. Doughnut - expenses by category      2. Pie  - expenses by payment method
//   3. Bar      - income vs expense/month   4. Line - daily spending

if (requireAuth()) {
  initLayout('analytics', 'Analytics', 'Visualise where your money goes');

  const el = (id) => document.getElementById(id);
  el('monthPicker').value = currentMonthLocal();

  const charts = {}; // keep chart objects so we can destroy them before redrawing
  let lastData = null;

  function drawChart(key, canvasId, config) {
    if (charts[key]) charts[key].destroy();
    charts[key] = new Chart(el(canvasId), config);
  }

  // Tooltip text for bar charts, e.g. "Income: ₹30,000"
  const moneyTooltip = (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`;

  async function loadAnalytics() {
    try {
      const month = el('monthPicker').value || currentMonthLocal();
      lastData = await apiRequest(`/analytics?month=${month}&months=${el('rangePicker').value}`);
      renderAll(lastData);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderAll(data) {
    const t = chartTheme();
    el('catMonth').textContent = monthLabel(data.month);
    el('dailyMonth').textContent = monthLabel(data.month);

    // ---- 1. Doughnut: category breakdown ----
    const cats = data.categoryBreakdown;
    const catTotal = cats.reduce((s, c) => s + c.total, 0);
    el('categoryEmpty').classList.toggle('hidden', cats.length > 0);
    drawChart('category', 'categoryChart', {
      type: 'doughnut',
      data: {
        labels: cats.map((c) => c.category),
        datasets: [{
          data: cats.map((c) => c.total),
          backgroundColor: cats.map((c) => categoryColor(c.category)), // fixed color per category
          borderColor: t.surface, borderWidth: 2, hoverOffset: 6,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '62%',
        plugins: {
          legend: { position: 'right', labels: { color: t.text, usePointStyle: true } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)} (${((ctx.parsed / catTotal) * 100).toFixed(1)}%)` } },
        },
      },
    });
    el('categoryTable').innerHTML = cats.length
      ? cats.map((c) => `<tr><td><span class="swatch" style="background:${categoryColor(c.category)}"></span> ${escapeHtml(c.category)}</td>
          <td class="num">${formatCurrency(c.total)}</td><td class="num">${((c.total / catTotal) * 100).toFixed(1)}%</td></tr>`).join('')
      : '<tr><td colspan="3" class="text-muted">No data</td></tr>';

    // ---- 2. Pie: payment methods ----
    const pays = data.paymentMethodBreakdown;
    el('paymentEmpty').classList.toggle('hidden', pays.length > 0);
    drawChart('payment', 'paymentChart', {
      type: 'pie',
      data: {
        labels: pays.map((p) => p.method),
        datasets: [{ data: pays.map((p) => p.total), backgroundColor: t.series.slice(0, pays.length), borderColor: t.surface, borderWidth: 2 }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { color: t.text, usePointStyle: true } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)}` } },
        },
      },
    });
    el('paymentTable').innerHTML = pays.length
      ? pays.map((p) => `<tr><td>${escapeHtml(p.method)}</td><td class="num">${formatCurrency(p.total)}</td></tr>`).join('')
      : '<tr><td colspan="2" class="text-muted">No data</td></tr>';

    // ---- 3. Bar: monthly income vs expense ----
    const trend = data.monthlyTrend;
    const axisMoney = (v) => '₹' + Number(v).toLocaleString('en-IN');
    drawChart('monthly', 'monthlyChart', {
      type: 'bar',
      data: {
        labels: trend.map((m) => monthLabel(m.month)),
        datasets: [
          { label: 'Income', data: trend.map((m) => m.income), backgroundColor: t.income, borderRadius: 4, maxBarThickness: 32 },
          { label: 'Expenses', data: trend.map((m) => m.expense), backgroundColor: t.expense, borderRadius: 4, maxBarThickness: 32 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: t.text, usePointStyle: true } }, tooltip: { callbacks: { label: moneyTooltip } } },
        scales: {
          x: { ticks: { color: t.text }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: t.text, callback: axisMoney }, grid: { color: t.grid } },
        },
      },
    });
    el('monthlyTable').innerHTML = [...trend].reverse()
      .map((m) => `<tr><td>${monthLabel(m.month)}</td><td class="num">${formatCurrency(m.income)}</td>
        <td class="num">${formatCurrency(m.expense)}</td><td class="num">${formatCurrency(m.savings)}</td></tr>`).join('');

    // ---- 4. Line: daily spending ----
    const daily = data.dailyTrend;
    // In the current month, days after today have not happened yet -> leave them empty (null), not ₹0
    const isCurrentMonth = data.month === currentMonthLocal();
    const today = new Date().getDate();
    drawChart('daily', 'dailyChart', {
      type: 'line',
      data: {
        labels: daily.map((d) => d.day),
        datasets: [{
          label: 'Spent',
          data: daily.map((d) => (isCurrentMonth && d.day > today ? null : d.total)),
          borderColor: t.expense, borderWidth: 2, backgroundColor: t.expense + '22', fill: true,
          cubicInterpolationMode: 'monotone', // smooth curve that never dips below ₹0
          pointRadius: 0, pointHoverRadius: 5,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false }, // hover anywhere -> show that day
        plugins: {
          legend: { display: false }, // only one series, the title explains it
          tooltip: { callbacks: { title: (items) => `Day ${items[0].label}`, label: (ctx) => `Spent: ${formatCurrency(ctx.parsed.y)}` } },
        },
        scales: {
          x: { ticks: { color: t.text, maxTicksLimit: 16 }, grid: { display: false }, title: { display: true, text: 'Day of month', color: t.text } },
          y: { beginAtZero: true, ticks: { color: t.text, callback: axisMoney }, grid: { color: t.grid } },
        },
      },
    });
    const spentDays = daily.filter((d) => d.total > 0);
    el('dailyTable').innerHTML = spentDays.length
      ? spentDays.map((d) => `<tr><td>${d.day}</td><td class="num">${formatCurrency(d.total)}</td></tr>`).join('')
      : '<tr><td colspan="2" class="text-muted">No spending this month</td></tr>';
  }

  el('monthPicker').addEventListener('change', loadAnalytics);
  el('rangePicker').addEventListener('change', loadAnalytics);
  window.addEventListener('themechange', () => lastData && renderAll(lastData)); // redraw with new colors

  loadAnalytics();
}
