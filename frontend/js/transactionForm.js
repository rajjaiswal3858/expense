// js/transactionForm.js
// The "Add / Edit transaction" pop-up form. Used by the Dashboard and the
// Transactions page, so it lives in its own file (no duplicated code).
//
// Usage:  openTransactionForm(null, onSaved)          -> add new
//         openTransactionForm(transaction, onSaved)   -> edit existing

let txFormOnSaved = null; // function to call after a successful save
let txEditingId = null; // id of the transaction being edited (null = new)

function buildTransactionModal(meta) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.id = 'txModal';
  modal.innerHTML = `
    <form class="modal" id="txForm" novalidate role="dialog" aria-modal="true" aria-labelledby="txModalTitle">
      <div class="modal-header">
        <h3 id="txModalTitle">Add transaction</h3>
        <button type="button" class="icon-btn" data-close="txModal" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="form-error hidden" id="txFormError" role="alert"></div>

      <div class="form-group">
        <label>Type</label>
        <div class="type-toggle">
          <input type="radio" name="txType" id="txTypeExpense" value="expense" checked />
          <label for="txTypeExpense"><i class="fa-solid fa-arrow-trend-down"></i> Expense</label>
          <input type="radio" name="txType" id="txTypeIncome" value="income" />
          <label for="txTypeIncome"><i class="fa-solid fa-arrow-trend-up"></i> Income</label>
        </div>
      </div>

      <div class="form-group">
        <label for="txTitle">Title *</label>
        <input type="text" id="txTitle" class="input" maxlength="60" placeholder="e.g. Groceries" required />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="txAmount">Amount (₹) *</label>
          <input type="number" id="txAmount" class="input" min="0.01" step="0.01" placeholder="0.00" required />
        </div>
        <div class="form-group">
          <label for="txDate">Date *</label>
          <input type="date" id="txDate" class="input" required />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="txCategory">Category *</label>
          <select id="txCategory" class="input" required></select>
        </div>
        <div class="form-group">
          <label for="txPayment">Payment method *</label>
          <select id="txPayment" class="input" required></select>
        </div>
      </div>

      <div class="form-group">
        <label for="txDescription">Description (optional)</label>
        <textarea id="txDescription" class="input" maxlength="200" placeholder="Any notes..."></textarea>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-close="txModal">Cancel</button>
        <button type="submit" class="btn btn-primary" id="txSubmitBtn"><i class="fa-solid fa-check"></i> Save</button>
      </div>
    </form>`;
  document.body.appendChild(modal);

  fillSelect(document.getElementById('txPayment'), meta.paymentMethods);

  // "Salary" only makes sense for income -> rebuild category list when type changes
  modal.querySelectorAll('input[name="txType"]').forEach((radio) =>
    radio.addEventListener('change', () => updateCategoryOptions(meta))
  );

  document.getElementById('txForm').addEventListener('submit', submitTransactionForm);
}

function updateCategoryOptions(meta, selected) {
  const type = document.querySelector('input[name="txType"]:checked').value;
  const select = document.getElementById('txCategory');
  const current = selected || select.value;
  const list = type === 'expense' ? meta.categories.filter((c) => c !== 'Salary') : meta.categories;
  fillSelect(select, list, 'Select category');
  if (list.includes(current)) select.value = current;
}

async function openTransactionForm(transaction, onSaved) {
  const meta = await getMeta();
  if (!document.getElementById('txModal')) buildTransactionModal(meta);

  txFormOnSaved = onSaved;
  txEditingId = transaction ? transaction._id : null;
  showFormError(document.getElementById('txFormError'), '');

  document.getElementById('txModalTitle').textContent = transaction ? 'Edit transaction' : 'Add transaction';
  const type = transaction ? transaction.type : 'expense';
  document.getElementById(type === 'income' ? 'txTypeIncome' : 'txTypeExpense').checked = true;
  updateCategoryOptions(meta, transaction ? transaction.category : '');
  if (!transaction) document.getElementById('txCategory').value = '';

  document.getElementById('txTitle').value = transaction ? transaction.title : '';
  document.getElementById('txAmount').value = transaction ? transaction.amount : '';
  document.getElementById('txDate').value = transaction ? transaction.date.slice(0, 10) : todayLocal();
  document.getElementById('txPayment').value = transaction ? transaction.paymentMethod : 'UPI';
  document.getElementById('txDescription').value = transaction ? transaction.description || '' : '';

  openModal('txModal');
  setTimeout(() => document.getElementById('txTitle').focus(), 100);
}

async function submitTransactionForm(e) {
  e.preventDefault();
  const errorBox = document.getElementById('txFormError');

  const body = {
    type: document.querySelector('input[name="txType"]:checked').value,
    title: document.getElementById('txTitle').value.trim(),
    amount: parseFloat(document.getElementById('txAmount').value),
    date: document.getElementById('txDate').value,
    category: document.getElementById('txCategory').value,
    paymentMethod: document.getElementById('txPayment').value,
    description: document.getElementById('txDescription').value.trim(),
  };

  // Client-side validation for quick feedback
  if (!body.title) return showFormError(errorBox, 'Please enter a title.');
  if (!(body.amount > 0)) return showFormError(errorBox, 'Amount must be greater than 0.');
  if (!body.date) return showFormError(errorBox, 'Please choose a date.');
  if (!body.category) return showFormError(errorBox, 'Please choose a category.');
  showFormError(errorBox, '');

  const btn = document.getElementById('txSubmitBtn');
  setLoading(btn, true, 'Saving...');
  try {
    if (txEditingId) {
      await apiRequest(`/transactions/${txEditingId}`, { method: 'PUT', body });
      showToast('Transaction updated');
    } else {
      await apiRequest('/transactions', { method: 'POST', body });
      showToast('Transaction added');
    }
    closeModal('txModal');
    if (txFormOnSaved) txFormOnSaved();
  } catch (err) {
    showFormError(errorBox, err.message);
  } finally {
    setLoading(btn, false);
  }
}
