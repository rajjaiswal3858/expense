// js/budgets.js
// Budgets page: create / edit / delete budgets and show progress bars,
// 80% warnings and exceeded alerts.

if (requireAuth()) {
  initLayout('budgets', 'Budgets', 'Monthly and category-wise spending limits');

  const el = (id) => document.getElementById(id);
  const monthPicker = el('monthPicker');
  monthPicker.value = currentMonthLocal();

  let budgets = [];
  let editingId = null;

  async function loadBudgets() {
    try {
      const data = await apiRequest(`/budgets?month=${monthPicker.value || currentMonthLocal()}`);
      budgets = data.budgets;
      el('countTotal').textContent = data.summary.total;
      el('countSafe').textContent = data.summary.safe;
      el('countWarning').textContent = data.summary.warning;
      el('countExceeded').textContent = data.summary.exceeded;
      renderAlerts();
      renderBudgets(data.month);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderAlerts() {
    const exceeded = budgets.filter((b) => b.status === 'exceeded');
    const warning = budgets.filter((b) => b.status === 'warning');
    let html = '';
    if (exceeded.length) {
      html += `<div class="alert alert-danger"><i class="fa-solid fa-circle-exclamation"></i><div>
        <strong>Budget exceeded!</strong>You have gone over: ${exceeded.map((b) => escapeHtml(b.category)).join(', ')}.</div></div>`;
    }
    if (warning.length) {
      html += `<div class="alert alert-warning"><i class="fa-solid fa-triangle-exclamation"></i><div>
        <strong>Careful!</strong>80% or more used: ${warning.map((b) => escapeHtml(b.category)).join(', ')}.</div></div>`;
    }
    el('alertsBox').innerHTML = html ? `<div style="margin-bottom:18px">${html}</div>` : '';
  }

  function statusText(b) {
    if (b.status === 'exceeded') return `<i class="fa-solid fa-circle-exclamation"></i> Exceeded by ${formatCurrency(-b.remaining)}`;
    if (b.status === 'warning') return `<i class="fa-solid fa-triangle-exclamation"></i> ${b.percent}% used - only ${formatCurrency(b.remaining)} left`;
    return `<i class="fa-solid fa-circle-check"></i> On track - ${formatCurrency(b.remaining)} left`;
  }

  function renderBudgets(month) {
    const grid = el('budgetGrid');
    if (budgets.length === 0) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1"><i class="fa-solid fa-bullseye"></i>
        <p>No budgets set for ${monthLabel(month)}.</p>
        <button type="button" class="btn btn-primary btn-sm" id="emptyAddBtn"><i class="fa-solid fa-plus"></i> Set a budget</button></div>`;
      el('emptyAddBtn').addEventListener('click', () => openBudgetForm(null));
      return;
    }

    // "Overall" first, then categories alphabetically
    const sorted = [...budgets].sort((a, b) => (a.category === 'Overall' ? -1 : b.category === 'Overall' ? 1 : a.category.localeCompare(b.category)));

    grid.innerHTML = sorted
      .map(
        (b) => `<div class="card budget-card">
          <div class="budget-top">
            <div class="budget-name">
              <div class="tx-icon" style="color:${categoryColor(b.category)}"><i class="fa-solid ${categoryIcon(b.category)}"></i></div>
              <div>${escapeHtml(b.category)}<div class="tx-meta">${monthLabel(b.month)}</div></div>
            </div>
            <div class="actions" style="display:flex;gap:6px">
              <button type="button" class="icon-btn" data-edit="${b._id}" title="Edit" aria-label="Edit ${escapeHtml(b.category)} budget"><i class="fa-solid fa-pen"></i></button>
              <button type="button" class="icon-btn danger" data-delete="${b._id}" title="Delete" aria-label="Delete ${escapeHtml(b.category)} budget"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
          <div class="budget-amounts"><span>Spent <strong>${formatCurrency(b.spent)}</strong></span><span class="text-muted">of ${formatCurrency(b.limit)}</span></div>
          <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(b.percent, 100)}">
            <div class="progress-bar ${b.status}" data-width="${Math.min(b.percent, 100)}"></div>
          </div>
          <div class="budget-status status-${b.status}">${statusText(b)}</div>
        </div>`
      )
      .join('');

    // Animate the bars from 0 to their width
    requestAnimationFrame(() =>
      grid.querySelectorAll('.progress-bar').forEach((bar) => (bar.style.width = `${bar.dataset.width}%`))
    );
  }

  // ---------- Add / Edit form ----------
  async function openBudgetForm(budget) {
    const meta = await getMeta();
    fillSelect(el('budgetCategory'), meta.budgetCategories, 'Select category');
    editingId = budget ? budget._id : null;
    el('budgetModalTitle').textContent = budget ? 'Edit budget' : 'Set budget';
    el('budgetCategory').value = budget ? budget.category : '';
    el('budgetMonth').value = budget ? budget.month : monthPicker.value || currentMonthLocal();
    el('budgetLimit').value = budget ? budget.limit : '';
    showFormError(el('budgetFormError'), '');
    openModal('budgetModal');
  }

  el('budgetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      category: el('budgetCategory').value,
      month: el('budgetMonth').value,
      limit: parseFloat(el('budgetLimit').value),
    };
    const errorBox = el('budgetFormError');
    if (!body.category) return showFormError(errorBox, 'Please choose a category.');
    if (!body.month) return showFormError(errorBox, 'Please choose a month.');
    if (!(body.limit >= 1)) return showFormError(errorBox, 'Limit must be at least ₹1.');

    const btn = el('budgetSubmitBtn');
    setLoading(btn, true, 'Saving...');
    try {
      if (editingId) {
        await apiRequest(`/budgets/${editingId}`, { method: 'PUT', body });
        showToast('Budget updated');
      } else {
        await apiRequest('/budgets', { method: 'POST', body });
        showToast('Budget created');
      }
      closeModal('budgetModal');
      monthPicker.value = body.month; // show the month that was just saved
      loadBudgets();
    } catch (err) {
      showFormError(errorBox, err.message);
    } finally {
      setLoading(btn, false);
    }
  });

  // ---------- Events ----------
  el('budgetGrid').addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit]');
    const deleteBtn = e.target.closest('[data-delete]');
    if (editBtn) openBudgetForm(budgets.find((b) => b._id === editBtn.dataset.edit));
    if (deleteBtn) {
      const b = budgets.find((x) => x._id === deleteBtn.dataset.delete);
      if (!(await confirmDialog(`Delete the ${b.category} budget for ${monthLabel(b.month)}?`))) return;
      try {
        await apiRequest(`/budgets/${b._id}`, { method: 'DELETE' });
        showToast('Budget deleted');
        loadBudgets();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  el('addBudgetBtn').addEventListener('click', () => openBudgetForm(null));
  monthPicker.addEventListener('change', loadBudgets);

  loadBudgets();
}
