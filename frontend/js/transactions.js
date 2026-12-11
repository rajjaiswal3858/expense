// js/transactions.js
// Transactions page: list with search, filters, sorting, pagination,
// and add / edit / delete actions.

if (requireAuth()) {
  initLayout('transactions', 'Transactions', 'Add, search and manage your income & expenses');

  const PAGE_SIZE = 10;
  let currentPage = 1;
  let totalPages = 1;
  let transactionsOnPage = []; // keep the loaded rows so "Edit" can find them

  const el = (id) => document.getElementById(id);

  // Build the query string from the filter inputs, e.g. ?type=expense&category=Food&page=1
  function buildQuery() {
    const params = new URLSearchParams();
    const values = {
      search: el('search').value.trim(),
      type: el('filterType').value,
      category: el('filterCategory').value,
      startDate: el('startDate').value,
      endDate: el('endDate').value,
      sort: el('sort').value,
    };
    Object.entries(values).forEach(([key, value]) => value && params.set(key, value));
    params.set('page', currentPage);
    params.set('limit', PAGE_SIZE);
    return params.toString();
  }

  async function loadTransactions() {
    if (el('startDate').value && el('endDate').value && el('startDate').value > el('endDate').value) {
      showToast('"From" date must be before "To" date', 'error');
      return;
    }
    try {
      const data = await apiRequest(`/transactions?${buildQuery()}`);
      transactionsOnPage = data.transactions;
      totalPages = data.pagination.pages;

      // If we deleted the last item on the last page, go back one page
      if (data.transactions.length === 0 && currentPage > 1) {
        currentPage -= 1;
        return loadTransactions();
      }
      renderTable(data.transactions);
      renderTotals(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderTable(list) {
    const body = el('txBody');
    if (list.length === 0) {
      const filtered = ['search', 'filterType', 'filterCategory', 'startDate', 'endDate'].some((id) => el(id).value);
      body.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-receipt"></i>
        <p>${filtered ? 'No transactions match your filters.' : 'No transactions yet. Add your first one!'}</p></div></td></tr>`;
      return;
    }

    // escapeHtml() on every user-entered value -> prevents XSS
    body.innerHTML = list
      .map(
        (tx) => `<tr>
          <td style="white-space:nowrap">${formatDate(tx.date)}</td>
          <td><div style="font-weight:500">${escapeHtml(tx.title)}</div>
              ${tx.description ? `<div class="desc" title="${escapeHtml(tx.description)}">${escapeHtml(tx.description)}</div>` : ''}</td>
          <td><span class="badge badge-soft"><span class="swatch" style="background:${categoryColor(tx.category)}"></span>${escapeHtml(tx.category)}</span></td>
          <td class="hide-sm"><span class="badge badge-${tx.type}">${tx.type === 'income' ? 'Income' : 'Expense'}</span></td>
          <td class="hide-sm">${escapeHtml(tx.paymentMethod)}</td>
          <td class="num ${tx.type === 'income' ? 'text-income' : 'text-expense'}" style="font-weight:600;white-space:nowrap">
            ${tx.type === 'income' ? '+' : '−'}${formatCurrency(tx.amount)}</td>
          <td><div class="actions">
            <button type="button" class="icon-btn" data-edit="${tx._id}" title="Edit" aria-label="Edit ${escapeHtml(tx.title)}"><i class="fa-solid fa-pen"></i></button>
            <button type="button" class="icon-btn danger" data-delete="${tx._id}" title="Delete" aria-label="Delete ${escapeHtml(tx.title)}"><i class="fa-solid fa-trash"></i></button>
          </div></td>
        </tr>`
      )
      .join('');
  }

  function renderTotals(data) {
    const { income, expense } = data.totals;
    el('resultCount').textContent = data.pagination.total;
    el('filteredIncome').textContent = formatCurrency(income);
    el('filteredExpense').textContent = formatCurrency(expense);
    el('filteredNet').textContent = formatCurrency(income - expense);
    el('pageInfo').textContent = `Page ${data.pagination.page} of ${data.pagination.pages}`;
    el('prevPage').disabled = currentPage <= 1;
    el('nextPage').disabled = currentPage >= totalPages;
  }

  async function deleteTransaction(id) {
    const tx = transactionsOnPage.find((t) => t._id === id);
    const ok = await confirmDialog(`Delete "${tx ? tx.title : 'this transaction'}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
      showToast('Transaction deleted');
      loadTransactions();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ---------- Events ----------
  // One click listener on the table body handles all Edit/Delete buttons (event delegation)
  el('txBody').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    const deleteBtn = e.target.closest('[data-delete]');
    if (editBtn) {
      const tx = transactionsOnPage.find((t) => t._id === editBtn.dataset.edit);
      if (tx) openTransactionForm(tx, loadTransactions);
    }
    if (deleteBtn) deleteTransaction(deleteBtn.dataset.delete);
  });

  const reloadFromFirstPage = () => {
    currentPage = 1;
    loadTransactions();
  };
  el('search').addEventListener('input', debounce(reloadFromFirstPage, 400));
  ['filterType', 'filterCategory', 'startDate', 'endDate', 'sort'].forEach((id) =>
    el(id).addEventListener('change', reloadFromFirstPage)
  );

  el('resetFilters').addEventListener('click', () => {
    el('filterForm').reset();
    reloadFromFirstPage();
  });

  el('prevPage').addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      loadTransactions();
    }
  });
  el('nextPage').addEventListener('click', () => {
    if (currentPage < totalPages) {
      currentPage += 1;
      loadTransactions();
    }
  });

  el('addTxBtn').addEventListener('click', () => openTransactionForm(null, reloadFromFirstPage));

  // Fill the category filter from the backend, then load data
  getMeta()
    .then((meta) => fillSelect(el('filterCategory'), meta.categories, 'All categories'))
    .catch((err) => showToast(err.message, 'error'))
    .finally(loadTransactions);
}
