// js/insights.js
// Shows the rule-based Smart Insights from GET /api/insights.

if (requireAuth()) {
  initLayout('insights', 'Smart Insights', 'Personal tips based on your spending');

  const el = (id) => document.getElementById(id);
  el('monthPicker').value = currentMonthLocal();

  const LEVEL_ICONS = {
    success: 'fa-circle-check',
    warning: 'fa-triangle-exclamation',
    danger: 'fa-circle-exclamation',
    tip: 'fa-lightbulb',
    info: 'fa-circle-info',
  };

  async function loadInsights() {
    try {
      const data = await apiRequest(`/insights?month=${el('monthPicker').value || currentMonthLocal()}`);
      renderHighlights(data);
      renderSuggestions(data.suggestions);
      renderLast3(data);
      renderComparison(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderHighlights(data) {
    const h = data.highlights;

    // Highest category
    if (h.highestCategory) {
      el('hiCategory').textContent = h.highestCategory.category;
      el('hiCategoryMeta').textContent = `${formatCurrency(h.highestCategory.total)} · ${h.highestCategory.percent}% of expenses`;
    } else {
      el('hiCategory').textContent = '—';
      el('hiCategoryMeta').textContent = 'No expenses this month';
    }

    // Change vs previous month
    const change = h.expenseChange;
    if (change.percent === null) {
      el('hiChange').textContent = '—';
      el('hiChange').className = 'value';
      el('hiChangeMeta').textContent = `No expenses in ${monthLabel(data.previousMonth)} to compare`;
    } else {
      const up = change.percent > 0;
      el('hiChange').textContent = `${up ? '▲' : change.percent < 0 ? '▼' : ''} ${Math.abs(change.percent)}%`;
      el('hiChange').className = `value ${up ? 'text-expense' : 'text-income'}`;
      el('hiChangeMeta').textContent = `${formatCurrency(change.current)} vs ${formatCurrency(change.previous)}`;
    }

    // Savings
    el('hiSavings').textContent = formatCurrency(h.savings);
    el('hiSavings').className = `value ${h.savings < 0 ? 'text-expense' : 'text-income'}`;
    el('hiSavingsMeta').textContent = h.savingsRate === null ? 'No income recorded' : `${h.savingsRate}% of income saved`;

    // Trend
    const trendText = { increasing: 'Increasing', decreasing: 'Decreasing', stable: 'Stable / mixed' };
    el('hiTrend').textContent = trendText[h.trend];
    el('hiTrend').className = `value ${h.trend === 'increasing' ? 'text-expense' : h.trend === 'decreasing' ? 'text-income' : ''}`;
    el('hiTrendMeta').textContent = 'Based on the last 3 months of expenses';

    el('dailyAvg').textContent =
      `Average daily spend: ${formatCurrency(h.averageDailySpend)}` +
      (h.projectedExpense !== null ? ` · Projected for this month: ${formatCurrency(h.projectedExpense)}` : '');
  }

  function renderSuggestions(list) {
    // Text from the server is escaped too - good habit even for "trusted" data
    el('suggestions').innerHTML = list.length
      ? list.map((s) => `<div class="alert alert-${s.level}"><i class="fa-solid ${LEVEL_ICONS[s.level] || LEVEL_ICONS.info}"></i>
          <div><strong>${escapeHtml(s.title)}</strong>${escapeHtml(s.message)}</div></div>`).join('')
      : `<div class="alert alert-success"><i class="fa-solid fa-circle-check"></i><div><strong>Looking good!</strong>No issues found for this month.</div></div>`;
  }

  function renderLast3(data) {
    el('last3Body').innerHTML = [...data.last3Months].reverse()
      .map((m) => `<tr><td>${monthLabel(m.month)}</td><td class="num text-income">${formatCurrency(m.income)}</td>
        <td class="num text-expense">${formatCurrency(m.expense)}</td><td class="num" style="font-weight:600">${formatCurrency(m.savings)}</td></tr>`)
      .join('');
  }

  function renderComparison(data) {
    el('compareLabel').textContent = `${monthLabel(data.previousMonth)} → ${monthLabel(data.month)}`;
    const rows = data.categoryComparison;
    el('compareBody').innerHTML = rows.length
      ? rows.map((c) => {
          const up = c.difference > 0;
          const changeText = c.percent === null ? (c.current > 0 ? 'New' : '—') : `${up ? '+' : ''}${c.percent}%`;
          return `<tr>
            <td><span class="swatch" style="background:${categoryColor(c.category)}"></span> ${escapeHtml(c.category)}</td>
            <td class="num">${formatCurrency(c.previous)}</td>
            <td class="num">${formatCurrency(c.current)}</td>
            <td class="num ${up ? 'text-expense' : c.difference < 0 ? 'text-income' : ''}">${changeText}</td></tr>`;
        }).join('')
      : '<tr><td colspan="4" class="text-muted">No expenses in these two months.</td></tr>';
  }

  el('monthPicker').addEventListener('change', loadInsights);
  loadInsights();
}
