const defaultCategories = [
  { name: 'Fruits', type: 'Need', emoji: '🍎', cap: 450 },
  { name: 'Dairy Items', type: 'Need', emoji: '🥛', cap: 550 },
  { name: 'Milk', type: 'Need', emoji: '🥛', cap: 450 },
  { name: 'Butter Milk', type: 'Need', emoji: '🧃', cap: 250 },
  { name: 'Flowers / Devotion', type: 'Need', emoji: '🌼', cap: 300 },
  { name: 'Snacks', type: 'Want', emoji: '🍟', cap: 350 },
  { name: 'Ice Cream', type: 'Want', emoji: '🍦', cap: 250 },
  { name: 'Petrol', type: 'Need', emoji: '⛽', cap: 900 },
  { name: 'Cricket / Tennis Ball', type: 'Want', emoji: '🏏', cap: 250 },
  { name: 'Gym Fees', type: 'Need', emoji: '🏋️', cap: 800 },
  { name: 'Recharge', type: 'Need', emoji: '📱', cap: 350 },
  { name: 'Basic Needs', type: 'Need', emoji: '🛒', cap: 600 },
  { name: 'College', type: 'Need', emoji: '🎒', cap: 500 },
  { name: 'Medicine', type: 'Need', emoji: '💊', cap: 400 },
  { name: 'Travel', type: 'Need', emoji: '🚌', cap: 500 },
  { name: 'Shopping', type: 'Want', emoji: '🛍️', cap: 400 },
  { name: 'Food Outside', type: 'Want', emoji: '🍔', cap: 400 },
  { name: 'Other', type: 'Need', emoji: '✨', cap: 400 }
];

const state = {
  budget: JSON.parse(localStorage.getItem('pc_budget')) || { income: 3000, savingTarget: 500 },
  expenses: JSON.parse(localStorage.getItem('pc_expenses')) || [],
  theme: localStorage.getItem('pc_theme') || 'dark'
};

const qs = (id) => document.getElementById(id);
let categoryChart;

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function daysLeftInMonth() {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(last - now.getDate() + 1, 1);
}

function daysPassedInMonth() {
  return new Date().getDate();
}

function save() {
  localStorage.setItem('pc_budget', JSON.stringify(state.budget));
  localStorage.setItem('pc_expenses', JSON.stringify(state.expenses));
  localStorage.setItem('pc_theme', state.theme);
}

function currentMonthExpenses() {
  const now = new Date();
  return state.expenses.filter(exp => {
    const d = new Date(exp.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
}

function getTotals() {
  const expenses = currentMonthExpenses();
  const income = Number(state.budget.income || 0);
  const target = Number(state.budget.savingTarget || 0);
  const spent = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  const remaining = income - spent;
  const safeSpendable = Math.max(income - target - spent, 0);
  const dailyLimit = safeSpendable / daysLeftInMonth();
  const wants = expenses.filter(e => e.type === 'Want').reduce((sum, e) => sum + Number(e.amount), 0);
  const needs = expenses.filter(e => e.type === 'Need').reduce((sum, e) => sum + Number(e.amount), 0);
  return { expenses, income, target, spent, remaining, safeSpendable, dailyLimit, wants, needs };
}

function renderCategories() {
  const categorySelect = qs('expenseCategory');
  const checkCategory = qs('checkCategory');
  const chips = qs('quickCategories');
  categorySelect.innerHTML = '<option value="">Select category</option>';
  checkCategory.innerHTML = '';
  chips.innerHTML = '';

  defaultCategories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat.name;
    option.textContent = `${cat.emoji} ${cat.name}`;
    categorySelect.appendChild(option);

    const checkOption = document.createElement('option');
    checkOption.value = cat.name;
    checkOption.textContent = `${cat.emoji} ${cat.name}`;
    checkCategory.appendChild(checkOption);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = `${cat.emoji} ${cat.name}`;
    chip.onclick = () => {
      qs('expenseCategory').value = cat.name;
      qs('expenseType').value = cat.type;
      if (!qs('expenseName').value.trim()) qs('expenseName').value = cat.name;
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    };
    chips.appendChild(chip);
  });
}

function renderStats() {
  const { income, spent, remaining, dailyLimit } = getTotals();
  qs('incomeStat').textContent = formatCurrency(income);
  qs('spentStat').textContent = formatCurrency(spent);
  qs('remainingStat').textContent = formatCurrency(remaining);
  qs('dailyLimitStat').textContent = formatCurrency(Math.floor(dailyLimit));
  qs('heroRemaining').textContent = formatCurrency(remaining);

  const usedPercent = income ? Math.min((spent / income) * 100, 100) : 0;
  qs('spendMeter').style.width = `${usedPercent}%`;
  qs('heroMessage').textContent = usedPercent < 45 ? 'Nice control. Keep the same pace.' : usedPercent < 75 ? 'Spending speed is medium. Track wants carefully.' : 'High spending zone. Avoid unnecessary expenses.';
}

function renderTable() {
  const tbody = qs('expenseTable');
  tbody.innerHTML = '';
  const expenses = [...currentMonthExpenses()].sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!expenses.length) {
    tbody.innerHTML = '<tr><td colspan="6">No expenses added this month.</td></tr>';
    return;
  }

  expenses.forEach(exp => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${new Date(exp.date).toLocaleDateString('en-IN')}</td>
      <td><strong>${exp.name}</strong><br><small>${exp.note || ''}</small></td>
      <td>${exp.category}</td>
      <td>${exp.type}</td>
      <td><strong>${formatCurrency(exp.amount)}</strong></td>
      <td><button class="delete-row" data-id="${exp.id}">Delete</button></td>
    `;
    tbody.appendChild(row);
  });

  document.querySelectorAll('.delete-row').forEach(btn => {
    btn.onclick = () => {
      state.expenses = state.expenses.filter(exp => exp.id !== btn.dataset.id);
      save();
      renderAll();
    };
  });
}

function renderReport() {
  const box = qs('reportBox');
  const { expenses, income, target, spent, remaining, wants, needs, dailyLimit } = getTotals();
  const byCategory = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
    return acc;
  }, {});
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const expectedSpendByToday = ((income - target) / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()) * daysPassedInMonth();
  const paceDiff = spent - expectedSpendByToday;

  let status = 'You are in control. Keep adding expenses daily.';
  let statusClass = '';
  if (remaining < target) {
    status = 'Saving risk: your remaining balance is below your saving target. Pause all wants now.';
    statusClass = 'danger';
  } else if (paceDiff > 300) {
    status = `Fast spending: you are around ${formatCurrency(Math.round(paceDiff))} ahead of your safe pace.`;
    statusClass = 'warning';
  }

  box.innerHTML = `
    <div class="report-item ${statusClass}"><strong>Status:</strong> ${status}</div>
    <div class="report-item"><strong>Need Spending:</strong> ${formatCurrency(needs)}</div>
    <div class="report-item warning"><strong>Want Spending:</strong> ${formatCurrency(wants)}. This is your easiest saving area.</div>
    <div class="report-item"><strong>Highest Category:</strong> ${topCategory ? `${topCategory[0]} - ${formatCurrency(topCategory[1])}` : 'No data yet'}</div>
    <div class="report-item"><strong>Safe Daily Limit Left:</strong> ${formatCurrency(Math.floor(dailyLimit))} per day after protecting ${formatCurrency(target)} saving.</div>
  `;
}

function renderChart() {
  const ctx = qs('categoryChart');
  const { expenses } = getTotals();
  const byCategory = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
    return acc;
  }, {});
  const labels = Object.keys(byCategory);
  const data = Object.values(byCategory);

  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels.length ? labels : ['No Expenses'],
      datasets: [{
        data: data.length ? data : [1],
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: getComputedStyle(document.body).getPropertyValue('--text') } }
      }
    }
  });
}

function categorySpent(category) {
  return currentMonthExpenses()
    .filter(exp => exp.category === category)
    .reduce((sum, exp) => sum + Number(exp.amount), 0);
}

function smartAdvice() {
  const amount = Number(qs('checkAmount').value);
  const name = qs('checkName').value.trim() || 'this item';
  const category = qs('checkCategory').value;
  const type = qs('checkType').value;
  const { income, target, spent, remaining, safeSpendable, dailyLimit, wants } = getTotals();
  const box = qs('decisionBox');

  if (!amount || amount <= 0) {
    box.textContent = 'Enter a valid spending amount first.';
    return;
  }

  const cat = defaultCategories.find(c => c.name === category) || defaultCategories[defaultCategories.length - 1];
  const alreadyInCategory = categorySpent(category);
  const afterRemaining = remaining - amount;
  const afterSafe = safeSpendable - amount;
  const monthDays = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const expectedSpendByToday = ((income - target) / monthDays) * daysPassedInMonth();
  const paceAfter = spent + amount - expectedSpendByToday;
  const categoryAfter = alreadyInCategory + amount;

  let score = 100;
  let verdict = '✅ Good decision';
  let tone = 'This purchase looks manageable.';
  const points = [];

  if (type === 'Want') {
    score -= 22;
    points.push(`It is marked as a Want, so use the 24-hour rule before buying.`);
  } else {
    points.push(`It is marked as a Need, so it has higher priority.`);
  }

  if (amount > dailyLimit) {
    score -= 18;
    points.push(`It uses ${(dailyLimit ? amount / dailyLimit : amount).toFixed(1)}x of today’s safe limit.`);
  } else {
    points.push(`It stays inside today’s safe limit of ${formatCurrency(Math.floor(dailyLimit))}.`);
  }

  if (afterRemaining < target) {
    score -= 35;
    points.push(`After buying, your balance becomes ${formatCurrency(afterRemaining)}, which breaks your saving target of ${formatCurrency(target)}.`);
  } else {
    points.push(`After buying, your expected remaining balance will be ${formatCurrency(afterRemaining)}.`);
  }

  if (categoryAfter > cat.cap) {
    score -= 15;
    points.push(`${category} will reach ${formatCurrency(categoryAfter)}, above the suggested monthly control limit of ${formatCurrency(cat.cap)}.`);
  } else {
    points.push(`${category} will stay around ${formatCurrency(categoryAfter)} this month.`);
  }

  if (paceAfter > 350) {
    score -= 12;
    points.push(`This pushes you ${formatCurrency(Math.round(paceAfter))} faster than your safe monthly pace.`);
  }

  if (type === 'Want' && wants + amount > income * 0.22) {
    score -= 10;
    points.push(`Your Want spending will become ${formatCurrency(wants + amount)}, which is high for a ${formatCurrency(income)} budget.`);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score < 45) {
    verdict = '❌ Avoid or postpone';
    tone = `Buying ${name} right now can hurt your month-end saving.`;
  } else if (score < 70) {
    verdict = '⚠️ Buy only if important';
    tone = `You can buy ${name}, but reduce another expense today.`;
  }

  const alternative = type === 'Want'
    ? `Try this: delay it for 24 hours, or buy a smaller option under ${formatCurrency(Math.max(20, Math.floor(dailyLimit / 2)))}.`
    : `Try this: buy it, but keep today’s remaining spending under ${formatCurrency(Math.max(0, Math.floor(dailyLimit - amount)))}.`;

  box.innerHTML = `
    <strong>${verdict} • Smart Score: ${score}/100</strong><br>
    ${tone}
    <ul class="decision-points">
      ${points.map(p => `<li>${p}</li>`).join('')}
    </ul>
    <strong>Suggestion:</strong> ${alternative}
  `;
}

function renderAll() {
  renderStats();
  renderTable();
  renderReport();
  renderChart();
}

function init() {
  document.body.classList.toggle('light', state.theme === 'light');
  qs('themeToggle').textContent = state.theme === 'light' ? '🌙 Dark' : '☀️ Light';
  qs('monthlyIncome').value = state.budget.income;
  qs('savingTarget').value = state.budget.savingTarget;
  qs('expenseDate').value = todayISO();
  qs('monthLabel').textContent = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  renderCategories();
  renderAll();
}

qs('budgetForm').addEventListener('submit', (e) => {
  e.preventDefault();
  state.budget.income = Number(qs('monthlyIncome').value);
  state.budget.savingTarget = Number(qs('savingTarget').value);
  save();
  renderAll();
});

qs('expenseForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const expense = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    name: qs('expenseName').value.trim(),
    amount: Number(qs('expenseAmount').value),
    date: qs('expenseDate').value,
    category: qs('expenseCategory').value,
    type: qs('expenseType').value,
    note: qs('expenseNote').value.trim()
  };

  state.expenses.push(expense);
  save();
  e.target.reset();
  qs('expenseDate').value = todayISO();
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  renderAll();
});

qs('checkBtn').addEventListener('click', smartAdvice);

qs('clearAllBtn').addEventListener('click', () => {
  if (confirm('Delete all saved expenses?')) {
    state.expenses = [];
    save();
    renderAll();
  }
});

qs('themeToggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  save();
  document.body.classList.toggle('light', state.theme === 'light');
  qs('themeToggle').textContent = state.theme === 'light' ? '🌙 Dark' : '☀️ Light';
  renderChart();
});

init();
