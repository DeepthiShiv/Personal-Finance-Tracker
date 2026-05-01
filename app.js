/* ══════════════════════════════════════════════
   FinWise – Personal Finance Tracker
   app.js  |  All logic
══════════════════════════════════════════════ */

'use strict';

// ── STATE ──────────────────────────────────────
let state = {
  income: 0,
  savingsGoal: 0,
  daysLeft: 0,
  food: 0,
  transport: 0,
  shopping: 0,
  others: 0,
  expenses: []          // array of {id, desc, amount, category, date}
};

const STORAGE_KEY = 'finwise_state_v1';

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw);
  } catch (_) {}
}

// ── DOM REFS ────────────────────────────────────
const $ = id => document.getElementById(id);

const inputIncome      = $('income');
const inputGoal        = $('savingsGoal');
const inputDaysLeft    = $('daysLeft');
const inputFood        = $('foodSpent');
const inputTransport   = $('transportSpent');
const inputShopping    = $('shoppingSpent');
const inputOther       = $('otherSpent');

const analyzeBtn       = $('analyzeBtn');
const addExpenseBtn    = $('addExpenseBtn');
const resetBtn         = $('resetBtn');

const summarySection   = $('summarySection');
const aiSection        = $('aiSection');
const expenseLogSection = $('expenseLogSection');

const aiThinking       = $('aiThinking');
const aiResults        = $('aiResults');

const expenseModal     = $('expenseModal');
const modalClose       = $('modalClose');
const modalCancel      = $('modalCancel');
const modalSave        = $('modalSave');

const expTableBody     = $('expTableBody');

// ── INIT ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  populateInputs();
  updateNavDate();
  setDefaultExpDate();
  if (state.income > 0) renderAll();
});

function updateNavDate() {
  const now = new Date();
  $('navDate').textContent = now.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
}

function setDefaultExpDate() {
  $('expDate').valueAsDate = new Date();
}

function populateInputs() {
  inputIncome.value    = state.income    || '';
  inputGoal.value      = state.savingsGoal || '';
  inputDaysLeft.value  = state.daysLeft  || '';
  inputFood.value      = state.food      || '';
  inputTransport.value = state.transport || '';
  inputShopping.value  = state.shopping  || '';
  inputOther.value     = state.others    || '';
}

// ── COLLECT FORM VALUES ─────────────────────────
function collectFormValues() {
  const income      = parseFloat(inputIncome.value)    || 0;
  const savingsGoal = parseFloat(inputGoal.value)      || 0;
  const daysLeft    = parseInt(inputDaysLeft.value)     || 30;
  const food        = parseFloat(inputFood.value)      || 0;
  const transport   = parseFloat(inputTransport.value) || 0;
  const shopping    = parseFloat(inputShopping.value)  || 0;
  const others      = parseFloat(inputOther.value)     || 0;

  if (income <= 0) { showToast('❌ Please enter your monthly income.', 'error'); return null; }

  return { income, savingsGoal, daysLeft, food, transport, shopping, others };
}

// ── ANALYZE BUTTON ──────────────────────────────
analyzeBtn.addEventListener('click', () => {
  const vals = collectFormValues();
  if (!vals) return;

  Object.assign(state, vals);
  saveState();

  renderAll();
});

function renderAll() {
  renderSummary();
  renderExpenseLog();
  runAI();
}

// ── SUMMARY SECTION ─────────────────────────────
function renderSummary() {
  const totalSpent = state.food + state.transport + state.shopping + state.others
    + state.expenses.reduce((s, e) => s + e.amount, 0);
  const balance    = state.income - totalSpent;
  const goal       = state.savingsGoal;

  $('statIncome').textContent   = fmt(state.income);
  $('statExpenses').textContent = fmt(totalSpent);
  $('statBalance').textContent  = fmt(Math.max(balance, 0));
  $('statGoal').textContent     = fmt(goal);

  const canSave = balance >= goal;
  $('statGoalStatus').textContent = canSave ? '✅ On track' : '⚠️ At risk';

  // Savings progress
  const saved = Math.max(state.income - totalSpent, 0);
  const pct   = goal > 0 ? Math.min((saved / goal) * 100, 100) : 0;

  $('savingsProgressBar').style.width = pct + '%';
  $('savingsPct').textContent         = Math.round(pct) + '%';
  $('ringPct').textContent            = Math.round(pct) + '%';
  $('progressDesc').textContent       =
    pct >= 100
      ? `🎉 You've already hit your savings goal!`
      : `You need ${fmt(Math.max(goal - saved, 0))} more to hit your goal.`;

  // SVG ring
  const circumference = 314;
  $('savingsRing').setAttribute('stroke-dashoffset', circumference - (pct / 100) * circumference);

  // Category bars
  const cats = [
    { name:'Food',       emoji:'🍔', val:state.food,      color:'#43e97b' },
    { name:'Transport',  emoji:'🚌', val:state.transport,  color:'#00d4ff' },
    { name:'Shopping',   emoji:'🛍️', val:state.shopping,   color:'#ff6b9d' },
    { name:'Others',     emoji:'📦', val:state.others,     color:'#ffa502' },
  ];
  const maxCat = Math.max(...cats.map(c => c.val), 1);
  $('categoryList').innerHTML = cats.map(c => {
    const w = Math.round((c.val / maxCat) * 100);
    return `<div class="cat-row">
      <span class="cat-emoji">${c.emoji}</span>
      <div class="cat-info">
        <div class="cat-name">
          <span>${c.name}</span>
          <span class="cat-amount">${fmt(c.val)}</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${w}%;background:${c.color}"></div>
        </div>
      </div>
    </div>`;
  }).join('');

  summarySection.classList.remove('hidden');
}

// ── AI ENGINE (client-side logic) ───────────────
function runAI() {
  aiSection.classList.remove('hidden');
  aiThinking.classList.remove('hidden');
  aiResults.classList.add('hidden');

  // Simulate async "thinking"
  setTimeout(() => {
    const result = generateSuggestions();
    applyAIResults(result);
    aiThinking.classList.add('hidden');
    aiResults.classList.remove('hidden');
  }, 1800);
}

function generateSuggestions() {
  const { income, savingsGoal, daysLeft, food, transport, shopping, others } = state;
  const loggedExtra = state.expenses.reduce((s, e) => s + e.amount, 0);

  const totalSpent = food + transport + shopping + others + loggedExtra;
  const balance    = income - totalSpent;
  const spendable  = Math.max(balance - savingsGoal, 0);

  // Safe limits
  const weeklyLimit = parseFloat(((spendable / daysLeft) * 7).toFixed(0));
  const dailyLimit  = parseFloat((spendable / daysLeft).toFixed(0));

  // Category budgets (weekly)
  const foodBudget     = Math.round(weeklyLimit * 0.50);
  const shoppingBudget = Math.round(weeklyLimit * 0.20);

  // Detect overspending
  const warnings = [];
  const avgDailyAllowed = income / 30;

  if (food > income * 0.30)     warnings.push(`Food spending (${fmt(food)}) is above 30% of income. Try meal prepping or cooking at home.`);
  if (shopping > income * 0.15) warnings.push(`Shopping (${fmt(shopping)}) exceeds 15% of income. Consider a cooling-off period before purchases.`);
  if (transport > income * 0.10) warnings.push(`Transport (${fmt(transport)}) is high. Explore public transit or carpooling options.`);
  if (balance < savingsGoal)    warnings.push(`Current balance (${fmt(balance)}) is below your savings goal (${fmt(savingsGoal)}). Reduce discretionary spending immediately.`);
  if (balance < 0)              warnings.push(`⚠️ You are overspending your income by ${fmt(Math.abs(balance))}!`);

  // Savings suggestion
  let savingsSuggestion = '';
  if (balance >= savingsGoal && savingsGoal > 0) {
    savingsSuggestion = `Great news! You're on track to save ${fmt(savingsGoal)} this month. Consider putting the surplus ${fmt(balance - savingsGoal)} into a recurring deposit or SIP for long-term wealth building.`;
  } else if (balance > 0) {
    const deficit = savingsGoal - balance;
    savingsSuggestion = `You need to save an additional ${fmt(deficit)} to reach your goal. With ${daysLeft} days left, cutting ₹${Math.ceil(deficit / daysLeft)} per day from discretionary spending will get you there.`;
  } else {
    savingsSuggestion = `Your expenses currently exceed your income. Focus on essentials only and avoid any non-essential purchases until you're back in the positive.`;
  }

  // Tips
  const tips = [
    `Set a weekly cash envelope of ${fmt(weeklyLimit)} — once it's gone, stop spending until next week.`,
    `Use UPI payment history to audit your food spending every Sunday evening. Small restaurant visits add up fast.`,
    `Apply the 24-hour rule: wait one full day before any online purchase over ₹500 to avoid impulse buying.`,
    `Your safe daily limit is ${fmt(dailyLimit)}. Track each transaction in this app to stay accountable.`,
    `Automate your savings — transfer ${fmt(savingsGoal)} to a separate account on salary day so you never accidentally spend it.`,
  ].slice(0, 3);

  return { weeklyLimit, dailyLimit, budgets: { food: foodBudget, shopping: shoppingBudget }, savingsSuggestion, warnings, tips };
}

function applyAIResults(r) {
  $('weeklyLimit').textContent  = fmt(r.weeklyLimit);
  $('dailyLimit').textContent   = fmt(r.dailyLimit);
  $('foodBudget').textContent   = fmt(r.budgets.food);
  $('shoppingBudget').textContent = fmt(r.budgets.shopping);
  $('savingsSuggestion').textContent = r.savingsSuggestion;

  // Warnings
  const warnBlock = $('warningsBlock');
  if (r.warnings.length > 0) {
    $('warnList').innerHTML = r.warnings.map(w => `<li>${w}</li>`).join('');
    warnBlock.classList.remove('hidden');
  } else {
    warnBlock.classList.add('hidden');
  }

  // Tips
  $('tipsList').innerHTML = r.tips.map((t, i) => `<li data-num="0${i+1}">${t}</li>`).join('');

  expenseLogSection.classList.remove('hidden');
}

// ── EXPENSE LOG ─────────────────────────────────
function renderExpenseLog() {
  expenseLogSection.classList.remove('hidden');
  if (state.expenses.length === 0) {
    expTableBody.innerHTML = `<tr class="empty-row"><td colspan="5">No expenses logged yet. Click "Log New Expense" to start.</td></tr>`;
    return;
  }
  expTableBody.innerHTML = state.expenses.slice().reverse().map(e => {
    const badge = badgeFor(e.category);
    return `<tr>
      <td>${formatDate(e.date)}</td>
      <td>${badge}</td>
      <td>${escHtml(e.desc)}</td>
      <td class="amount-cell">−${fmt(e.amount)}</td>
      <td><button class="del-btn" onclick="deleteExpense('${e.id}')" title="Delete">🗑</button></td>
    </tr>`;
  }).join('');
}

function badgeFor(cat) {
  const map = { food:'🍔 Food', transport:'🚌 Transport', shopping:'🛍️ Shopping', others:'📦 Others' };
  const cls = { food:'badge-food', transport:'badge-transport', shopping:'badge-shopping', others:'badge-others' };
  return `<span class="cat-badge ${cls[cat]}">${map[cat]}</span>`;
}

window.deleteExpense = function(id) {
  state.expenses = state.expenses.filter(e => e.id !== id);
  // Update category totals
  recalcCategoryTotals();
  saveState();
  renderAll();
  showToast('🗑️ Expense deleted.', 'info');
};

function recalcCategoryTotals() {
  // Reset base category spends to stored direct inputs (don't double count)
  // Expense log amounts are additive on top of the form inputs
  // (form inputs represent "already spent before logging", expenses are individual items)
}

// ── MODAL ───────────────────────────────────────
addExpenseBtn.addEventListener('click', openModal);
modalClose.addEventListener('click', closeModal);
modalCancel.addEventListener('click', closeModal);
expenseModal.addEventListener('click', e => { if (e.target === expenseModal) closeModal(); });

function openModal() {
  expenseModal.classList.remove('hidden');
  setDefaultExpDate();
  $('expDesc').focus();
}

function closeModal() {
  expenseModal.classList.add('hidden');
  $('expDesc').value   = '';
  $('expAmount').value = '';
}

modalSave.addEventListener('click', () => {
  const desc     = $('expDesc').value.trim();
  const amount   = parseFloat($('expAmount').value) || 0;
  const category = $('expCategory').value;
  const date     = $('expDate').value || new Date().toISOString().split('T')[0];

  if (!desc)    { showToast('❌ Please enter a description.', 'error'); return; }
  if (amount <= 0) { showToast('❌ Enter a valid amount.', 'error'); return; }

  const entry = { id: genId(), desc, amount, category, date };
  state.expenses.push(entry);

  // Add to relevant category total
  if (category === 'food')      state.food      = (state.food      || 0) + amount;
  else if (category === 'transport') state.transport = (state.transport || 0) + amount;
  else if (category === 'shopping')  state.shopping  = (state.shopping  || 0) + amount;
  else                               state.others    = (state.others    || 0) + amount;

  // Update form inputs
  populateInputs();
  saveState();
  closeModal();
  if (state.income > 0) renderAll();
  showToast('✅ Expense logged successfully!', 'success');
});

// ── RESET ───────────────────────────────────────
resetBtn.addEventListener('click', () => {
  if (!confirm('Reset all data? This cannot be undone.')) return;
  state = { income:0, savingsGoal:0, daysLeft:0, food:0, transport:0, shopping:0, others:0, expenses:[] };
  saveState();
  populateInputs();
  summarySection.classList.add('hidden');
  aiSection.classList.add('hidden');
  expenseLogSection.classList.add('hidden');
  showToast('↺ Data reset successfully.', 'info');
});

// ── HELPERS ─────────────────────────────────────
function fmt(n) {
  return '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── TOAST ───────────────────────────────────────
function showToast(msg, type = 'info') {
  const tc   = $('toastContainer');
  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  const el   = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
  tc.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; el.style.transition = '0.4s'; setTimeout(() => el.remove(), 400); }, 3000);
}

// ── SVG GRADIENT (ring) ─────────────────────────
function injectSvgGradient() {
  const svg = document.querySelector('.ring-svg');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `<linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="#6c63ff"/>
    <stop offset="100%" stop-color="#00d4ff"/>
  </linearGradient>`;
  svg.prepend(defs);
}
injectSvgGradient();
