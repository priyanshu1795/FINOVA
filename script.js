/* ========================================
   FINOVA — Smart Finance Tracker
   script.js — Core Application Logic
   ======================================== */

'use strict';

/* === APP STATE === */
window.FINOVA_APP = {
  transactions: [],
  goals: [],
  budgets: { total: 0, categories: {} },
  currency: '₹',
  currentFilter: 'all',
  categoryFilter: 'all',
  editingId: null,
  currentType: 'income',

  /* ---- Local Storage ---- */
  save() {
    localStorage.setItem('finova_transactions', JSON.stringify(this.transactions));
    localStorage.setItem('finova_goals', JSON.stringify(this.goals));
    localStorage.setItem('finova_budgets', JSON.stringify(this.budgets));
    localStorage.setItem('finova_currency', this.currency);
  },
  load() {
    this.transactions = JSON.parse(localStorage.getItem('finova_transactions') || '[]');
    this.goals = JSON.parse(localStorage.getItem('finova_goals') || '[]');
    this.budgets = JSON.parse(localStorage.getItem('finova_budgets') || '{"total":0,"categories":{}}');
    this.currency = localStorage.getItem('finova_currency') || '₹';
  },

  /* ---- Format Currency ---- */
  formatAmount(amount) {
    const sym = this.currency;
    const abs = Math.abs(amount);
    let formatted;
    if (sym === '₹') {
      // Indian number format
      formatted = abs.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    } else {
      formatted = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return sym + formatted;
  },

  /* ---- Compute Totals ---- */
  getTotals() {
    const income = this.transactions.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
    const expenses = this.transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
    const balance = income - expenses;
    const savings = balance;
    return { income, expenses, balance, savings };
  },

  getMonthlyTotals() {
    const now = new Date();
    const m = now.getMonth(); const y = now.getFullYear();
    const monthly = this.transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === m && d.getFullYear() === y;
    });
    const income = monthly.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
    const expenses = monthly.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
    return { income, expenses, savings: income-expenses, count: monthly.length };
  },

  /* ---- Category Icons ---- */
  getCategoryIcon(cat) {
    const map = {
      Food:'🍔', Travel:'✈️', Shopping:'🛍️', Bills:'🧾',
      Education:'📚', Health:'🏥', Entertainment:'🎬',
      Salary:'💼', Freelancing:'💻', Investment:'📈',
      Business:'🏢', Other:'📦'
    };
    return map[cat] || '💰';
  },

  /* ---- Category Color ---- */
  getCategoryColor(cat) {
    return FINOVA_CHARTS.CATEGORY_COLORS[cat] || '#94a3b8';
  }
};

const APP = window.FINOVA_APP;

/* ========================================
   INITIALIZATION
   ======================================== */
document.addEventListener('DOMContentLoaded', () => {
  APP.load();
  initUI();
  renderAll();
  populateTips();
  populateCategoryBudgetInputs();
  renderGoals();

  // Set today's date as default
  const txnDate = document.getElementById('txn-date');
  if (txnDate) txnDate.value = new Date().toISOString().split('T')[0];

  // Set current month label
  const monthLabel = document.getElementById('current-month-label');
  if (monthLabel) {
    monthLabel.textContent = new Date().toLocaleString('default',{month:'long', year:'numeric'});
  }

  // Currency prefix init
  updateCurrencyPrefixes();

  // Set type button styles
  setType(APP.currentType);

  // Animate counters
  setTimeout(animateCounters, 400);
});

/* ========================================
   UI INITIALIZATION
   ======================================== */
function initUI() {
  // Theme
  const savedTheme = localStorage.getItem('finova_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const toggle = document.getElementById('theme-toggle');
  if (savedTheme === 'light') toggle.classList.add('active');

  toggle.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('finova_theme', next);
    toggle.classList.toggle('active');
    // Re-render charts with new colors
    setTimeout(() => FINOVA_CHARTS.updateAll(APP.transactions, APP.currency), 100);
  });

  // Hamburger / sidebar
  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  // Navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.getAttribute('data-section');
      navigateTo(section);
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  // "View All" buttons
  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.getAttribute('data-nav')));
  });

  // Add transaction button
  document.getElementById('btn-add-transaction').addEventListener('click', addTransaction);

  // Currency selector
  const currencySelect = document.getElementById('currency-select');
  currencySelect.value = APP.currency;
  currencySelect.addEventListener('change', () => {
    APP.currency = currencySelect.value;
    APP.save();
    updateCurrencyPrefixes();
    renderAll();
  });

  // Export button
  document.getElementById('btn-export').addEventListener('click', exportPDF);

  // Search
  document.getElementById('search-input').addEventListener('input', renderHistory);
}

/* ========================================
   NAVIGATION
   ======================================== */
function navigateTo(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const section = document.getElementById(sectionId);
  if (section) section.classList.add('active');

  const navItem = document.querySelector(`[data-section="${sectionId}"]`);
  if (navItem) navItem.classList.add('active');

  const titles = {
    dashboard: ['Dashboard', 'Welcome back, your finances at a glance'],
    'add-transaction': ['Add Transaction', 'Record a new income or expense'],
    analytics: ['Analytics', 'Visualize your financial data'],
    budget: ['Budget Planner', 'Set and track your spending limits'],
    history: ['Transaction History', 'Browse and manage all transactions'],
    goals: ['Savings Goals', 'Track your financial targets'],
    tips: ['Finance Tips', 'Smart advice for better money management'],
  };

  const [title, subtitle] = titles[sectionId] || ['FINOVA', ''];
  document.getElementById('page-title').textContent = title;
  document.getElementById('page-subtitle').textContent = subtitle;

  // Re-render charts when analytics section opens
  if (sectionId === 'analytics') {
    setTimeout(() => FINOVA_CHARTS.updateAll(APP.transactions, APP.currency), 100);
  }
  if (sectionId === 'history') renderHistory();
  if (sectionId === 'budget') renderBudget();
}

/* ========================================
   TRANSACTION TYPE TOGGLE
   ======================================== */
function setType(type) {
  APP.currentType = type;
  const btnIncome = document.getElementById('btn-income');
  const btnExpense = document.getElementById('btn-expense');
  btnIncome.classList.remove('active','income-active','expense-active');
  btnExpense.classList.remove('active','income-active','expense-active');
  if (type === 'income') {
    btnIncome.classList.add('active','income-active');
  } else {
    btnExpense.classList.add('active','expense-active');
  }
}

/* ========================================
   ADD TRANSACTION
   ======================================== */
function addTransaction() {
  const title = document.getElementById('txn-title').value.trim();
  const amount = parseFloat(document.getElementById('txn-amount').value);
  const category = document.getElementById('txn-category').value;
  const date = document.getElementById('txn-date').value;
  const note = document.getElementById('txn-note').value.trim();

  if (!title) { showToast('error','Missing Title','Please enter a transaction title.'); return; }
  if (!amount || amount <= 0) { showToast('error','Invalid Amount','Please enter a valid amount.'); return; }
  if (!category) { showToast('error','No Category','Please select a category.'); return; }
  if (!date) { showToast('error','No Date','Please select a date.'); return; }

  const txn = {
    id: Date.now(),
    title, amount, category, date, note,
    type: APP.currentType,
  };

  APP.transactions.unshift(txn);
  APP.save();
  renderAll();
  animateCounters();

  // Check budget warning
  if (txn.type === 'expense' && APP.budgets.total > 0) {
    const totals = APP.getTotals();
    const pct = (totals.expenses / APP.budgets.total) * 100;
    if (pct >= 100) showToast('error','Budget Exceeded!', `You've exceeded your monthly budget!`);
    else if (pct >= 80) showToast('warning','Budget Warning', `You've used ${pct.toFixed(0)}% of your budget.`);
  }

  showToast('success','Transaction Added', `${title} — ${APP.formatAmount(amount)} recorded.`);

  // Clear form
  document.getElementById('txn-title').value = '';
  document.getElementById('txn-amount').value = '';
  document.getElementById('txn-category').value = '';
  document.getElementById('txn-note').value = '';
}

/* ========================================
   RENDER ALL
   ======================================== */
function renderAll() {
  renderDashboard();
  renderHistory();
  renderBudget();
  FINOVA_CHARTS.updateAll(APP.transactions, APP.currency);
}

/* ========================================
   RENDER DASHBOARD
   ======================================== */
function renderDashboard() {
  const { income, expenses, balance, savings } = APP.getTotals();
  const monthly = APP.getMonthlyTotals();

  document.getElementById('total-balance').textContent = APP.formatAmount(balance);
  document.getElementById('total-income').textContent = APP.formatAmount(income);
  document.getElementById('total-expenses').textContent = APP.formatAmount(expenses);
  document.getElementById('total-savings').textContent = APP.formatAmount(savings);

  const savingsRate = income > 0 ? ((savings/income)*100).toFixed(1) : 0;
  document.getElementById('savings-rate').textContent = `${savingsRate}% savings rate`;
  document.getElementById('savings-rate').className = 'stat-change ' + (savings >= 0 ? 'positive' : 'negative');

  document.getElementById('month-income').textContent = APP.formatAmount(monthly.income);
  document.getElementById('month-expenses').textContent = APP.formatAmount(monthly.expenses);
  document.getElementById('month-savings').textContent = APP.formatAmount(monthly.savings);
  document.getElementById('month-transactions').textContent = monthly.count;

  // Recent transactions (last 5)
  const recentList = document.getElementById('recent-list');
  const recent = APP.transactions.slice(0, 5);
  if (recent.length === 0) {
    recentList.innerHTML = `<div class="empty-state"><div class="empty-icon">💳</div><p>No transactions yet. Add your first one!</p></div>`;
  } else {
    recentList.innerHTML = recent.map(t => transactionHTML(t, false)).join('');
  }
}

/* ========================================
   RENDER HISTORY
   ======================================== */
function renderHistory() {
  const search = (document.getElementById('search-input')?.value || '').toLowerCase();
  const catFilter = document.getElementById('category-filter')?.value || 'all';
  const list = document.getElementById('transactions-list');

  let filtered = APP.transactions.filter(t => {
    const matchSearch = t.title.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
    const matchType = APP.currentFilter === 'all' || t.type === APP.currentFilter;
    const matchCat = catFilter === 'all' || t.category === catFilter;
    return matchSearch && matchType && matchCat;
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">📂</div><p>No transactions match your filters.</p></div>`;
  } else {
    list.innerHTML = filtered.map(t => transactionHTML(t, true)).join('');
  }
}

/* ========================================
   TRANSACTION HTML
   ======================================== */
function transactionHTML(t, showActions) {
  const date = new Date(t.date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
  const sign = t.type === 'income' ? '+' : '-';
  const actions = showActions ? `
    <div class="txn-actions">
      <button class="btn-icon" onclick="openEdit(${t.id})" title="Edit">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
      </button>
      <button class="btn-icon delete" onclick="deleteTransaction(${t.id})" title="Delete">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
      </button>
    </div>` : '';

  return `
    <div class="transaction-item">
      <div class="txn-icon">${APP.getCategoryIcon(t.category)}</div>
      <div class="txn-info">
        <p class="txn-title">${escapeHtml(t.title)}</p>
        <p class="txn-meta">${t.category} · ${date}${t.note ? ' · ' + escapeHtml(t.note) : ''}</p>
      </div>
      <span class="txn-amount ${t.type}">${sign}${APP.formatAmount(t.amount)}</span>
      ${actions}
    </div>`;
}

/* ========================================
   EDIT TRANSACTION
   ======================================== */
function openEdit(id) {
  const t = APP.transactions.find(t => t.id === id);
  if (!t) return;
  APP.editingId = id;
  document.getElementById('edit-title').value = t.title;
  document.getElementById('edit-amount').value = t.amount;
  document.getElementById('edit-category').value = t.category;
  document.getElementById('edit-date').value = t.date;
  document.getElementById('edit-currency-prefix').textContent = APP.currency;
  document.getElementById('edit-modal').classList.add('active');
}

function saveEdit() {
  const t = APP.transactions.find(t => t.id === APP.editingId);
  if (!t) return;
  const title = document.getElementById('edit-title').value.trim();
  const amount = parseFloat(document.getElementById('edit-amount').value);
  const category = document.getElementById('edit-category').value;
  const date = document.getElementById('edit-date').value;
  if (!title || !amount || !date) { showToast('error','Incomplete','Please fill all fields.'); return; }
  t.title = title; t.amount = amount; t.category = category; t.date = date;
  APP.save();
  renderAll();
  closeModal();
  showToast('success','Updated','Transaction updated successfully.');
}

function closeModal() {
  document.getElementById('edit-modal').classList.remove('active');
  APP.editingId = null;
}

document.getElementById('edit-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('edit-modal')) closeModal();
});

/* ========================================
   DELETE TRANSACTION
   ======================================== */
function deleteTransaction(id) {
  APP.transactions = APP.transactions.filter(t => t.id !== id);
  APP.save();
  renderAll();
  showToast('info','Deleted','Transaction removed.');
}

/* ========================================
   FILTER TRANSACTIONS
   ======================================== */
function filterTransactions(type) {
  APP.currentFilter = type;
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  event.target.classList.add('active');
  renderHistory();
}

function filterByCategory() {
  APP.categoryFilter = document.getElementById('category-filter').value;
  renderHistory();
}

/* ========================================
   BUDGET
   ======================================== */
function populateCategoryBudgetInputs() {
  const cats = ['Food','Travel','Shopping','Bills','Education','Health','Entertainment'];
  const container = document.getElementById('category-budgets');
  if (!container) return;
  container.innerHTML = `<p style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">Category Limits (optional)</p>` +
    cats.map(cat => `
      <div class="cat-budget-input">
        <label>${APP.getCategoryIcon(cat)} ${cat}</label>
        <div class="amount-input-wrap" style="flex-shrink:0">
          <span class="currency-prefix">${APP.currency}</span>
          <input type="number" id="cat-budget-${cat}" placeholder="Limit" min="0"
            value="${APP.budgets.categories[cat] || ''}"
            onchange="updateCategoryBudget('${cat}', this.value)" style="width:130px" />
        </div>
      </div>`).join('');
}

function setTotalBudget() {
  const val = parseFloat(document.getElementById('total-budget-input').value);
  if (!val || val <= 0) { showToast('error','Invalid','Please enter a valid budget amount.'); return; }
  APP.budgets.total = val;
  APP.save();
  renderBudget();
  showToast('success','Budget Set', `Monthly budget set to ${APP.formatAmount(val)}.`);
}

function updateCategoryBudget(cat, val) {
  APP.budgets.categories[cat] = parseFloat(val) || 0;
  APP.save();
  renderBudget();
}

function renderBudget() {
  const totals = APP.getTotals();
  const monthly = APP.getMonthlyTotals();
  const spent = monthly.expenses;
  const total = APP.budgets.total;
  const remaining = total - spent;
  const pct = total > 0 ? Math.min((spent/total)*100, 100) : 0;

  document.getElementById('budget-total-display').textContent = APP.formatAmount(total);
  document.getElementById('budget-spent-display').textContent = APP.formatAmount(spent);
  document.getElementById('budget-remaining-display').textContent = APP.formatAmount(Math.max(0, remaining));
  document.getElementById('budget-remaining-display').className = 'budget-stat-value ' + (remaining >= 0 ? 'success' : 'danger');
  document.getElementById('budget-bar-fill').style.width = pct + '%';
  document.getElementById('budget-bar-fill').className = 'budget-bar-fill' + (pct >= 80 ? ' warning' : '');
  document.getElementById('budget-bar-label').textContent = `${pct.toFixed(1)}% used`;
  document.getElementById('budget-currency-prefix').textContent = APP.currency;

  if (document.getElementById('total-budget-input') && !document.getElementById('total-budget-input').value) {
    document.getElementById('total-budget-input').placeholder = `Enter total budget...`;
  }

  // Category breakdown
  const cats = ['Food','Travel','Shopping','Bills','Education','Health','Entertainment'];
  const catList = document.getElementById('category-budget-list');
  if (!catList) return;

  const catItems = cats.map(cat => {
    const catBudget = APP.budgets.categories[cat] || 0;
    const catSpent = APP.transactions.filter(t => {
      const d = new Date(t.date); const now = new Date();
      return t.type==='expense' && t.category===cat && d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    }).reduce((s,t)=>s+t.amount, 0);
    const catPct = catBudget > 0 ? Math.min((catSpent/catBudget)*100,100) : 0;
    const color = APP.getCategoryColor(cat);

    return catBudget > 0 ? `
      <div class="cat-budget-row">
        <div class="cat-budget-row-header">
          <span class="cat-budget-name">${APP.getCategoryIcon(cat)} ${cat}</span>
          <span class="cat-budget-amounts">${APP.formatAmount(catSpent)} / ${APP.formatAmount(catBudget)}</span>
        </div>
        <div class="cat-bar">
          <div class="cat-bar-fill" style="width:${catPct}%;background:${catPct>=100?'#f43f5e':color}"></div>
        </div>
      </div>` : '';
  }).filter(Boolean);

  catList.innerHTML = catItems.length ? catItems.join('') : `<p style="font-size:13px;color:var(--text-muted)">Set category limits above to see breakdown.</p>`;
}

/* ========================================
   GOALS
   ======================================== */
function addGoal() {
  const name = document.getElementById('goal-name').value.trim();
  const target = parseFloat(document.getElementById('goal-target').value);
  const current = parseFloat(document.getElementById('goal-current').value) || 0;
  const date = document.getElementById('goal-date').value;

  if (!name) { showToast('error','Missing Name','Please enter a goal name.'); return; }
  if (!target || target <= 0) { showToast('error','Invalid Target','Please enter a valid target amount.'); return; }

  const goal = { id: Date.now(), name, target, current, date };
  APP.goals.push(goal);
  APP.save();
  renderGoals();
  showToast('success','Goal Added', `"${name}" goal created!`);

  document.getElementById('goal-name').value = '';
  document.getElementById('goal-target').value = '';
  document.getElementById('goal-current').value = '';
  document.getElementById('goal-date').value = '';
}

function deleteGoal(id) {
  APP.goals = APP.goals.filter(g => g.id !== id);
  APP.save();
  renderGoals();
  showToast('info','Goal Removed','Savings goal deleted.');
}

function renderGoals() {
  const list = document.getElementById('goals-list');
  if (!list) return;
  if (APP.goals.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><p>Set your first savings goal!</p></div>`;
    return;
  }
  list.innerHTML = APP.goals.map(g => {
    const pct = Math.min((g.current/g.target)*100, 100).toFixed(1);
    const remaining = g.target - g.current;
    const dateStr = g.date ? new Date(g.date).toLocaleDateString('en-IN',{month:'short',year:'numeric'}) : 'No deadline';
    return `
      <div class="goal-card">
        <div class="goal-card-header">
          <span class="goal-card-name">🎯 ${escapeHtml(g.name)}</span>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="goal-card-date">Target: ${dateStr}</span>
            <button class="btn-icon delete" onclick="deleteGoal(${g.id})">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>
        <div class="goal-amounts">
          <div class="goal-amount-item"><p>Saved</p><p style="color:var(--income-color)">${APP.formatAmount(g.current)}</p></div>
          <div class="goal-amount-item"><p>Target</p><p>${APP.formatAmount(g.target)}</p></div>
          <div class="goal-amount-item"><p>Remaining</p><p style="color:var(--expense-color)">${APP.formatAmount(remaining)}</p></div>
        </div>
        <div class="goal-progress">
          <div class="goal-bar"><div class="goal-bar-fill" style="width:${pct}%"></div></div>
          <div class="goal-progress-label"><span>${pct}% complete</span><span>${remaining > 0 ? APP.formatAmount(remaining) + ' to go' : '✅ Goal reached!'}</span></div>
        </div>
      </div>`;
  }).join('');
}

/* ========================================
   TIPS
   ======================================== */
const TIPS = [
  { icon:'💡', title:'50/30/20 Rule', body:'Allocate 50% of income to needs, 30% to wants, and 20% to savings or debt repayment. This simple framework helps maintain financial balance.', tag:'Budgeting' },
  { icon:'🏦', title:'Emergency Fund First', body:'Before investing, build an emergency fund covering 3–6 months of expenses. This protects you from unexpected setbacks without derailing goals.', tag:'Safety Net' },
  { icon:'📉', title:'Track Every Expense', body:'Small expenses add up fast. Tracking every rupee helps identify spending patterns and find opportunities to save more each month.', tag:'Awareness' },
  { icon:'📈', title:'Start Investing Early', body:'The power of compounding rewards early investors. Even small amounts invested consistently can grow significantly over a decade.', tag:'Investing' },
  { icon:'🛒', title:'Avoid Impulse Buying', body:'Implement a 24-hour rule: wait a day before making non-essential purchases. Most impulse buys seem unnecessary the next day.', tag:'Spending' },
  { icon:'🎯', title:'Set SMART Goals', body:'Financial goals should be Specific, Measurable, Achievable, Relevant, and Time-bound. Vague goals rarely get achieved.', tag:'Goals' },
  { icon:'🔄', title:'Automate Savings', body:'Set up automatic transfers to your savings account on payday. Paying yourself first ensures saving happens before spending.', tag:'Savings' },
  { icon:'🚫', title:'Avoid High-Interest Debt', body:'Credit card debt with 18–42% annual interest can cripple finances. Pay off balances in full each month whenever possible.', tag:'Debt' },
  { icon:'📊', title:'Diversify Income', body:'Freelancing, investments, or a side business can supplement salary income and build financial resilience against job market volatility.', tag:'Income' },
];

function populateTips() {
  const grid = document.getElementById('tips-grid');
  if (!grid) return;
  grid.innerHTML = TIPS.map((tip, i) => `
    <div class="tip-card fade-in" style="animation-delay:${i*0.07}s">
      <div class="tip-icon">${tip.icon}</div>
      <h3>${tip.title}</h3>
      <p>${tip.body}</p>
      <span class="tip-tag">${tip.tag}</span>
    </div>`).join('');
}

/* ========================================
   ANIMATED COUNTERS
   ======================================== */
function animateCounters() {
  const { income, expenses, balance, savings } = APP.getTotals();
  animateValue('total-balance', balance);
  animateValue('total-income', income);
  animateValue('total-expenses', expenses);
  animateValue('total-savings', savings);
}

function animateValue(id, targetValue) {
  const el = document.getElementById(id);
  if (!el) return;
  const duration = 900;
  const start = performance.now();
  const isNegative = targetValue < 0;
  const abs = Math.abs(targetValue);

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = abs * eased;
    el.textContent = (isNegative ? '-' : '') + APP.formatAmount(current);
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = (isNegative ? '-' : '') + APP.formatAmount(abs);
  }
  requestAnimationFrame(update);
}

/* ========================================
   CURRENCY PREFIX UPDATE
   ======================================== */
function updateCurrencyPrefixes() {
  document.querySelectorAll('.currency-prefix').forEach(el => {
    el.textContent = APP.currency;
  });
  document.getElementById('currency-select').value = APP.currency;
  populateCategoryBudgetInputs();
}

/* ========================================
   TOAST NOTIFICATIONS
   ======================================== */
function showToast(type, title, message) {
  const container = document.getElementById('toast-container');
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]||'💬'}</span>
    <div class="toast-text">
      <p class="toast-title">${title}</p>
      ${message ? `<p class="toast-msg">${message}</p>` : ''}
    </div>
    <div class="toast-bar"></div>`;
  container.appendChild(toast);

  // Animate bar
  const bar = toast.querySelector('.toast-bar');
  bar.style.transition = 'width 3s linear';
  bar.style.width = '100%';
  setTimeout(() => { bar.style.width = '0%'; }, 50);

  // Remove
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3200);

  toast.addEventListener('click', () => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  });
}

/* ========================================
   EXPORT PDF
   ======================================== */
function exportPDF() {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) { showToast('error','Export Failed','jsPDF not available.'); return; }

  const doc = new jsPDF();
  const { income, expenses, balance, savings } = APP.getTotals();
  const sym = APP.currency;
  const now = new Date().toLocaleDateString('en-IN');

  // Header
  doc.setFillColor(79, 142, 247);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(255,255,255);
  doc.setFontSize(24); doc.setFont(undefined,'bold');
  doc.text('FINOVA', 20, 20);
  doc.setFontSize(11); doc.setFont(undefined,'normal');
  doc.text('Smart Finance Tracker Report', 20, 30);
  doc.text(`Generated: ${now}`, 140, 30);

  // Summary
  doc.setTextColor(30,30,30);
  doc.setFontSize(14); doc.setFont(undefined,'bold');
  doc.text('Financial Summary', 20, 55);
  doc.setFontSize(11); doc.setFont(undefined,'normal');
  doc.text(`Total Income:   ${sym}${income.toFixed(2)}`, 20, 68);
  doc.text(`Total Expenses: ${sym}${expenses.toFixed(2)}`, 20, 78);
  doc.text(`Net Balance:    ${sym}${balance.toFixed(2)}`, 20, 88);
  doc.text(`Net Savings:    ${sym}${savings.toFixed(2)}`, 20, 98);

  // Transactions
  doc.setFontSize(14); doc.setFont(undefined,'bold');
  doc.text('Transaction History', 20, 115);

  doc.setFillColor(240,244,255);
  doc.rect(15, 120, 180, 8, 'F');
  doc.setFontSize(9); doc.setFont(undefined,'bold');
  doc.setTextColor(79,142,247);
  doc.text('Date', 20, 126); doc.text('Title', 50, 126);
  doc.text('Category', 110, 126); doc.text('Type', 148, 126); doc.text('Amount', 170, 126);

  let y = 136;
  doc.setFont(undefined,'normal'); doc.setTextColor(50,50,50);
  APP.transactions.slice(0,30).forEach((t,i) => {
    if (y > 270) { doc.addPage(); y = 20; }
    if (i%2===0) { doc.setFillColor(248,250,255); doc.rect(15, y-5, 180, 8, 'F'); }
    doc.setFontSize(8);
    doc.text(new Date(t.date).toLocaleDateString('en-IN'), 20, y);
    doc.text(t.title.substring(0,25), 50, y);
    doc.text(t.category, 110, y);
    doc.text(t.type.toUpperCase(), 148, y);
    const color = t.type==='income' ? [16,185,129] : [244,63,94];
    doc.setTextColor(...color);
    doc.text((t.type==='income'?'+':'-') + sym + t.amount.toFixed(2), 170, y);
    doc.setTextColor(50,50,50);
    y += 9;
  });

  // Footer
  doc.setFontSize(8); doc.setTextColor(150,150,150);
  doc.text('Generated by FINOVA — Smart Finance Tracker', 20, 290);

  doc.save(`FINOVA_Report_${now.replace(/\//g,'-')}.pdf`);
  showToast('success','PDF Exported','Your financial report has been downloaded.');
}

/* ========================================
   UTILITY
   ======================================== */
function escapeHtml(str) {
  const map = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'};
  return String(str).replace(/[&<>"']/g, c => map[c]);
}
