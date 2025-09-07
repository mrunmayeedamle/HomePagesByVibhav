// ===== State =====
let isLoginMode = false;
let transactions = JSON.parse(localStorage.getItem('transactions') || '[]');
let doughnutChartInstance = null;
let barChartInstance = null;
let barChartMonthOffset = 0; // For bar chart navigation
// ===== Storage Keys =====
const K_USER = 'hb_user';
const K_PASS = 'hb_pass';
const K_LOGGED_IN = 'hb_loggedIn';

// ===== Elements =====
const authScreen = document.getElementById('authScreen');
const appScreen = document.getElementById('app');
const authTitle = document.getElementById('authTitle');
const authUser = document.getElementById('authUser');
const authPass = document.getElementById('authPass');
const authAction = document.getElementById('authAction');
const authToggle = document.getElementById('authToggle');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
const menuBtn = document.getElementById('menuBtn');
const pageTitle = document.getElementById('page-title');
const txTbody = document.getElementById('txTbody');
const userProfile = document.getElementById('userProfile');
const profileUsername = document.getElementById('profileUsername');
const profilePopup = document.getElementById('profilePopup');
const viewProfileBtn = document.getElementById('viewProfileBtn');
const popupLogoutBtn = document.getElementById('popupLogoutBtn');
const modeSelect = document.getElementById('mode');
const monthSelectorContainer = document.getElementById('monthSelectorContainer');
const monthSelect = document.getElementById('monthSelect');
const yearSelectorContainer = document.getElementById('yearSelectorContainer');
const yearSelect = document.getElementById('yearSelect');
const exportPdfBtn = document.getElementById('exportPdfBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const depositModal = document.getElementById('depositModal');
const withdrawModal = document.getElementById('withdrawModal');
const barChartPrevBtn = document.getElementById('barChartPrevBtn');
const barChartNextBtn = document.getElementById('barChartNextBtn');
const monthlyIncomeEl = document.getElementById('monthlyIncome');
const monthlyExpenseEl = document.getElementById('monthlyExpense');
const recentTxTbody = document.getElementById('recentTxTbody');
const profileUserEdit = document.getElementById('profileUserEdit');
const profileNewPass = document.getElementById('profileNewPass');
const saveProfileBtn = document.getElementById('saveProfileBtn');

// ===== Utilities =====
function formatCurrency(num) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(num);
}
function saveData() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

// ===== Authentication =====
function showAuthScreen() {
  authScreen.classList.remove('hidden');
  appScreen.classList.add('hidden');
}

function showAppScreen() {
  authScreen.classList.add('hidden');
  appScreen.classList.remove('hidden');
  showPage('dashboard');
  const user = localStorage.getItem(K_USER);
  if (user) {
    profileUsername.textContent = user;
  }
  updateUI();
}

authToggle.addEventListener('click', () => {
  isLoginMode = !isLoginMode;
  authTitle.textContent = isLoginMode ? 'Login' : 'Sign Up';
  authAction.textContent = isLoginMode ? 'Login' : 'Sign Up';
  authToggle.textContent = isLoginMode ? "Don't have an account? Sign Up" : 'Already have an account? Login';
});

authAction.addEventListener('click', () => {
  const user = authUser.value.trim();
  const pass = authPass.value.trim();
  if (!user || !pass) return alert('Please enter username and password.');

  if (isLoginMode) {
    if (localStorage.getItem(K_USER) === user && localStorage.getItem(K_PASS) === pass) {
      localStorage.setItem(K_LOGGED_IN, '1');
      showAppScreen();
    } else {
      alert('Invalid credentials.');
    }
  } else {
    localStorage.setItem(K_USER, user);
    localStorage.setItem(K_PASS, pass);
    localStorage.setItem(K_LOGGED_IN, '1');
    showAppScreen();
  }
});


// ===== Sidebar & Navigation =====
function setActiveMenu(pageId) {
  document.querySelectorAll('.sidebar .menu li').forEach(li => {
    li.classList.toggle('active', li.dataset.page === pageId);
  });
}

function showPage(pageId) {
  // hide all pages then show requested
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const page = document.getElementById(pageId);
  if (page) page.classList.remove('hidden');

  // update title and sidebar active
  pageTitle.innerText = pageId.charAt(0).toUpperCase() + pageId.slice(1);
  setActiveMenu(pageId);

  // If we are showing the profile page, populate the username
  if (pageId === 'profile') {
    profileUserEdit.value = localStorage.getItem(K_USER) || '';
  }

  // close mobile sidebar if open
  if (window.innerWidth <= 880) closeMobileSidebar();

  // update UI / charts as needed
  updateUI();
  if (pageId === 'reports') {
    barChartMonthOffset = 0; // Reset offset when navigating to reports page
    updateCharts();
  }
}

// handle clicks on sidebar items
document.querySelectorAll('.sidebar .menu li[data-page]').forEach(li => {
  li.addEventListener('click', () => {
    const pageId = li.dataset.page;
    if (!pageId) return;

    // Handle modal triggers differently from page navigation
    if (pageId === 'deposit') {
      openModal(depositModal, pageId);
    } else if (pageId === 'withdraw') {
      openModal(withdrawModal, pageId);
    } else {
      showPage(pageId);
    }
  });
});

// menu button behavior
menuBtn.addEventListener('click', () => {
  if (window.innerWidth <= 880) {
    const isOpen = sidebar.classList.contains('active');
    if (isOpen) closeMobileSidebar();
    else openMobileSidebar();
  } else {
    sidebar.classList.toggle('collapsed');
  }
});

function openMobileSidebar() {
  sidebar.classList.add('active');
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeMobileSidebar() {
  sidebar.classList.remove('active');
  overlay.classList.remove('show');
  document.body.style.overflow = '';
}
overlay.addEventListener('click', closeMobileSidebar);

window.addEventListener('resize', () => {
  if (window.innerWidth > 880) {
    overlay.classList.remove('show');
    sidebar.classList.remove('active');
    document.body.style.overflow = '';
  }
});

// ===== Modal Control =====
function openModal(modal, pageId) {
  if (!modal) return;
  setActiveMenu(pageId);
  modal.classList.add('active');
  if (window.innerWidth <= 880) closeMobileSidebar();
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove('active');
  // Optionally, deselect the menu item or revert to the last active page's menu item
}

// ===== Transactions: Add / Delete / Print =====
// Buttons
document.getElementById('addDepBtn').addEventListener('click', () => addTransaction('deposit'));
document.getElementById('addWBtn').addEventListener('click', () => addTransaction('withdraw'));
document.getElementById('clearAllBtn').addEventListener('click', clearAll);

function addTransaction(type) {
  let desc, amount, date;
  if (type === 'deposit') {
    desc = document.getElementById('descDep').value.trim();
    amount = parseFloat(document.getElementById('amountDep').value);
    date = document.getElementById('dateDep').value;
  } else if (type === 'withdraw') {
    desc = document.getElementById('descW').value.trim();
    amount = parseFloat(document.getElementById('amountW').value);
    amount = -Math.abs(amount || 0); // ensure negative
    date = document.getElementById('dateW').value;
  } else return;

  if (!desc || !date || isNaN(amount)) {
    alert('Please fill description, valid amount and date.');
    return;
  }

  const tx = { id: Date.now(), desc, amount, date };
  transactions.push(tx);
  saveData();
  alert(`${type.charAt(0).toUpperCase() + type.slice(1)} added successfully!`);
  clearForm(type);
  if (type === 'deposit') {
    closeModal(depositModal);
  } else {
    closeModal(withdrawModal);
  }
  updateUI();
  if (!document.getElementById('reports').classList.contains('hidden')) updateCharts();
}

function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  updateUI();
  if (!document.getElementById('reports').classList.contains('hidden')) updateCharts();
}

function clearForm(type) {
  if (type === 'deposit') {
    document.getElementById('descDep').value = '';
    document.getElementById('amountDep').value = '';
    document.getElementById('dateDep').value = '';
  } else {
    document.getElementById('descW').value = '';
    document.getElementById('amountW').value = '';
    document.getElementById('dateW').value = '';
  }
}

/**
 * Exports the currently filtered transactions to a PDF file.
 */
function exportToPdf() {
  const mode = modeSelect?.value || 'all';
  const filtered = filterByMode(transactions, mode);
  if (filtered.length === 0) return alert('No transactions to export.');

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const tableColumn = ["Date", "Description", "Amount (INR)"];
  const tableRows = [];

  filtered.forEach(tx => {
    const txData = [
      new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN'),
      tx.desc,
      new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(tx.amount)
    ];
    tableRows.push(txData);
  });

  doc.autoTable({
    head: [tableColumn],
    body: tableRows,
    startY: 20,
  });
  doc.text("Transactions Report", 14, 15);
  doc.save(`transactions-${mode}-${new Date().toISOString().slice(0,10)}.pdf`);
}

/**
 * Exports the currently filtered transactions to a CSV file.
 */
function exportToCsv() {
  const mode = modeSelect?.value || 'all';
  const filtered = filterByMode(transactions, mode);
  if (filtered.length === 0) return alert('No transactions to export.');

  const headers = ['Date', 'Description', 'Amount'];
  const csvRows = filtered.map(tx => {
    const dateStr = new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN');
    const desc = `"${tx.desc.replace(/"/g, '""')}"`; // Handle quotes
    return [dateStr, desc, tx.amount].join(',');
  });

  const csvString = [headers.join(','), ...csvRows].join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.setAttribute('href', URL.createObjectURL(blob));
  link.setAttribute('download', `transactions-${mode}-${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ===== Filtering & UI update =====
function filterByMode(list, mode) {
  if (!mode || mode === 'all') return list.slice().sort((a, b) => b.id - a.id); // newest-first
  const now = new Date();
  return list.filter(tx => {
    const txDate = new Date(tx.date + 'T00:00:00');
    if (mode === 'weekly') {
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(now.getDate() - 7);
      return txDate >= oneWeekAgo && txDate <= now;
    }
    if (mode === 'monthly') {
      const selectedMonth = parseInt(monthSelect.value, 10);
      return txDate.getMonth() === selectedMonth && txDate.getFullYear() === now.getFullYear();
    }
    if (mode === 'yearly') {
      const selectedYear = parseInt(yearSelect.value, 10);
      return txDate.getFullYear() === selectedYear;
    }
    return true;
  }).sort((a, b) => b.id - a.id);
}

function populateYearSelector() {
  const years = new Set(transactions.map(tx => new Date(tx.date + 'T00:00:00').getFullYear()));

  // If there are no transactions, default to the current year so the dropdown isn't empty.
  if (years.size === 0) {
    years.add(new Date().getFullYear());
  }
  yearSelect.innerHTML = '';
  const sortedYears = Array.from(years).sort((a, b) => b - a); // Descending order

  sortedYears.forEach(year => {
    const option = document.createElement('option');
    option.value = year;
    option.textContent = year;
    yearSelect.appendChild(option);
  });
}

function updateUI() {
  const mode = modeSelect?.value || 'all';
  const filtered = filterByMode(transactions, mode);

  txTbody.innerHTML = '';
  filtered.forEach(tx => {
    const tr = document.createElement('tr');
    const dateStr = new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN');
    const amt = tx.amount;
    const amtText = (amt > 0 ? '+' : '') + formatCurrency(amt);
    tr.innerHTML = `
      <td>${dateStr}</td>
      <td>${tx.desc}</td>
      <td style="color:${amt > 0 ? '#16a34a' : '#dc2626'}; font-weight:600;">${amtText}</td>
      <td>
        <button class="delete-btn" onclick="deleteTransaction(${tx.id})">Delete</button>
      </td>
    `;
    txTbody.appendChild(tr);
  });

  const totalIncome = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance = totalIncome - totalExpense;
  document.getElementById('balance').innerText = formatCurrency(balance);

  // ===== Dashboard Content =====
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthlyIncome = transactions
    .filter(t => {
      const txDate = new Date(t.date + 'T00:00:00');
      return t.amount > 0 && txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    })
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpense = transactions
    .filter(t => {
      const txDate = new Date(t.date + 'T00:00:00');
      return t.amount < 0 && txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    })
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  if (monthlyIncomeEl) monthlyIncomeEl.innerText = formatCurrency(monthlyIncome);
  if (monthlyExpenseEl) monthlyExpenseEl.innerText = formatCurrency(monthlyExpense);

  if (recentTxTbody) {
    recentTxTbody.innerHTML = '';
    const recentTxs = transactions.slice().sort((a, b) => b.id - a.id).slice(0, 5);
    
    if (recentTxs.length === 0) {
      recentTxTbody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#6b7280;">No recent transactions.</td></tr>';
    } else {
      recentTxs.forEach(tx => {
        const tr = document.createElement('tr');
        const dateStr = new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN');
        const amt = tx.amount;
        const amtText = (amt > 0 ? '+' : '') + formatCurrency(amt);
        tr.innerHTML = `<td>${dateStr}</td><td>${tx.desc}</td><td style="color:${amt > 0 ? '#16a34a' : '#dc2626'}; font-weight:500;">${amtText}</td>`;
        recentTxTbody.appendChild(tr);
      });
    }
  }

  if (!document.getElementById('reports').classList.contains('hidden')) updateCharts();
}

// ===== Chart =====
function updateCharts() {
  updateDoughnutChart();
  updateBarChart();
}

function updateDoughnutChart() {
  const doughnutCanvas = document.getElementById('reportChartDoughnut');
  if (!doughnutCanvas) return;

  const income = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  const ctx = doughnutCanvas.getContext('2d');
  if (doughnutChartInstance) doughnutChartInstance.destroy();
  doughnutChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Income (₹)', 'Expense (₹)'],
      datasets: [{ 
        data: [income, expense], 
        backgroundColor: ['#16a34a', '#dc2626'],
        borderColor: '#fff',
        borderWidth: 2
      }]
    },
    options: { 
      responsive: true, 
      plugins: { 
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: function(context) {
              return `${context.label}: ${formatCurrency(context.raw)}`;
            }
          }
        }
      } 
    }
  });
}

function updateBarChart() {
  const barCanvas = document.getElementById('reportChartBar');
  if (!barCanvas) return;

  const labels = [];
  const incomeData = [];
  const expenseData = [];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i + barChartMonthOffset, 1);
    const month = d.getMonth();
    const year = d.getFullYear();
    labels.push(d.toLocaleString('default', { month: 'short' }));

    const monthlyIncome = transactions.filter(tx => { const txDate = new Date(tx.date + 'T00:00:00'); return tx.amount > 0 && txDate.getMonth() === month && txDate.getFullYear() === year; }).reduce((sum, tx) => sum + tx.amount, 0);
    const monthlyExpense = transactions.filter(tx => { const txDate = new Date(tx.date + 'T00:00:00'); return tx.amount < 0 && txDate.getMonth() === month && txDate.getFullYear() === year; }).reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    incomeData.push(monthlyIncome);
    expenseData.push(monthlyExpense);
  }

  const ctx = barCanvas.getContext('2d');
  if (barChartInstance) barChartInstance.destroy();
  barChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        { label: 'Income (₹)', data: incomeData, backgroundColor: '#16a34a' },
        { label: 'Expense (₹)', data: expenseData, backgroundColor: '#dc2626' }
      ]
    },
    options: { responsive: true, scales: { y: { beginAtZero: true } }, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: function(context) { return `${context.dataset.label}: ${formatCurrency(context.raw)}`; } } } } }
  });
}

// ===== Settings: clear all =====
function clearAll() {
  if (!confirm('Are you sure you want to clear all transactions?')) return;
  transactions = [];
  saveData();
  updateUI();
  if (doughnutChartInstance) doughnutChartInstance.destroy();
  if (barChartInstance) barChartInstance.destroy();
}

// ===== Init on load =====
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(K_LOGGED_IN) === '1') {
    showAppScreen();
  } else {
    showAuthScreen();
  }
  
  populateYearSelector();

  if (modeSelect) {
    // Set initial state on load
    const now = new Date();
    monthSelect.value = now.getMonth();
    yearSelect.value = now.getFullYear();

    if (modeSelect.value === 'monthly') {
      monthSelectorContainer.classList.remove('hidden');
    }

    // Add listener for time period change
    modeSelect.addEventListener('change', () => {
      const mode = modeSelect.value;
      monthSelectorContainer.classList.toggle('hidden', mode !== 'monthly');
      yearSelectorContainer.classList.toggle('hidden', mode !== 'yearly');
      updateUI();
    });
  }
  if (monthSelect) monthSelect.addEventListener('change', updateUI);
  if (yearSelect) yearSelect.addEventListener('change', updateUI);
  exportPdfBtn.addEventListener('click', exportToPdf);
  exportCsvBtn.addEventListener('click', exportToCsv);
  
  // Modal close listeners
  document.querySelectorAll('.close-modal-btn').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.closest('.modal')));
  });
  window.addEventListener('click', (event) => {
    // Close if the user clicks on the dark background overlay
    if (event.target.classList.contains('modal')) {
      closeModal(event.target);
    }
  });

  // Bar chart navigation
  barChartPrevBtn.addEventListener('click', () => {
    barChartMonthOffset -= 6;
    updateBarChart();
  });
  barChartNextBtn.addEventListener('click', () => {
    barChartMonthOffset += 6;
    updateBarChart();
  });

  // Profile popup logic
  userProfile.addEventListener('click', (event) => {
    event.stopPropagation(); // Prevent window click from closing it immediately
    profilePopup.classList.toggle('hidden');
  });

  popupLogoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
      localStorage.removeItem(K_LOGGED_IN);
      profilePopup.classList.add('hidden'); // Hide popup on logout
      showAuthScreen();
    }
  });

  viewProfileBtn.addEventListener('click', () => {
    showPage('profile');
    profilePopup.classList.add('hidden');
  });

  // Close popup when clicking anywhere else on the page
  window.addEventListener('click', () => {
    if (!profilePopup.classList.contains('hidden')) profilePopup.classList.add('hidden');
  });

  // Save profile changes
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', () => {
      const newUser = profileUserEdit.value.trim();
      const newPass = profileNewPass.value;

      if (!newUser) {
        return alert('Username cannot be empty.');
      }

      // Update password only if new password field is filled
      if (newPass) {
        localStorage.setItem(K_PASS, newPass);
      }

      localStorage.setItem(K_USER, newUser);
      profileUsername.textContent = newUser;
      profileNewPass.value = '';
      alert('Profile updated successfully!');
    });
  }
});