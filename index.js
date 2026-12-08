/* =========================================
   1. DASHBOARD JAVASCRIPT
========================================= */

// Получаем сохранённые транзакции
function getDashboardTransactions() {
    try {
        const data = localStorage.getItem("finance_transactions");
        const transactions = data ? JSON.parse(data) : [];

        return Array.isArray(transactions) ? transactions : [];
    } catch (error) {
        console.error("Error loading transactions:", error);
        return [];
    }
}

// Получаем настройки пользователя
function getDashboardSettings() {
    try {
        const data = localStorage.getItem("finance_settings");
        return data ? JSON.parse(data) : {};
    } catch (error) {
        console.error("Error loading settings:", error);
        return {};
    }
}

// Форматирование денежных сумм
function dashboardFormatMoney(amount) {
    const settings = getDashboardSettings();
    const currency = settings.currency || "USD";

    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    } catch (error) {
        return `${Number(amount || 0).toFixed(2)} ${currency}`;
    }
}

// Подсчёт доходов, расходов и баланса
function calculateDashboardTotals(transactions) {
    let income = 0;
    let expense = 0;

    transactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "income") {
            income += amount;
        } else if (transaction.type === "expense") {
            expense += amount;
        }
    });

    return {
        income,
        expense,
        balance: income - expense
    };
}

// Обновление главных карточек
function updateDashboardCards() {
    const transactions = getDashboardTransactions();
    const totals = calculateDashboardTotals(transactions);

    const balanceElement = document.getElementById("totalBalance");
    const incomeElement = document.getElementById("totalIncome");
    const expenseElement = document.getElementById("totalExpense");

    if (balanceElement) {
        balanceElement.textContent = dashboardFormatMoney(totals.balance);
    }

    if (incomeElement) {
        incomeElement.textContent = dashboardFormatMoney(totals.income);
    }

    if (expenseElement) {
        expenseElement.textContent = dashboardFormatMoney(totals.expense);
    }
}

// Обновление финансового обзора
function updateDashboardOverview() {
    const transactions = getDashboardTransactions();
    const totals = calculateDashboardTotals(transactions);

    const incomeElement = document.getElementById("overviewIncome");
    const expenseElement = document.getElementById("overviewExpense");
    const balanceElement = document.getElementById("overviewBalance");

    if (incomeElement) {
        incomeElement.textContent = dashboardFormatMoney(totals.income);
    }

    if (expenseElement) {
        expenseElement.textContent = dashboardFormatMoney(totals.expense);
    }

    if (balanceElement) {
        balanceElement.textContent = dashboardFormatMoney(totals.balance);
    }
}

// Защита текста от HTML-вставок
function dashboardEscapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// Форматирование даты
function dashboardFormatDate(dateValue) {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    }).format(date);
}

// Отображение последних транзакций
function updateRecentTransactions() {
    const transactions = getDashboardTransactions();
    const container = document.getElementById("recentTransactions");

    if (!container) return;

    container.innerHTML = "";

    if (transactions.length === 0) {
        container.innerHTML = `
            <div class="transactions-empty-state">
                <i class="fa-solid fa-receipt"></i>
                <h3>No transactions yet</h3>
                <p>Your recent transactions will appear here.</p>
            </div>
        `;

        return;
    }

    const recentTransactions = [...transactions]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    recentTransactions.forEach(transaction => {
        const isIncome = transaction.type === "income";
        const amount = Number(transaction.amount) || 0;

        const item = document.createElement("div");
        item.className = "transaction-item";

        item.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-icon">
                    <i class="fa-solid ${
                        isIncome ? "fa-arrow-down" : "fa-arrow-up"
                    }"></i>
                </div>

                <div>
                    <h4>${dashboardEscapeHTML(
                        transaction.title || transaction.category || "Transaction"
                    )}</h4>
                    <p>${dashboardEscapeHTML(
                        transaction.category || "Other"
                    )}</p>
                </div>
            </div>

            <div class="transaction-details">
                <span class="${isIncome ? "income" : "expense"}">
                    ${isIncome ? "+" : "-"}${dashboardFormatMoney(amount)}
                </span>

                <p>${dashboardFormatDate(transaction.date)}</p>
            </div>
        `;

        container.appendChild(item);
    });
}

// Создание графика Dashboard
let dashboardChart = null;

function updateDashboardChart() {
    const canvas = document.getElementById("incomeExpenseChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const transactions = getDashboardTransactions();
    const periodSelect = document.getElementById("chartPeriod");

    const period = periodSelect ? periodSelect.value : "week";
    const now = new Date();

    const labels = [];
    const incomeData = [];
    const expenseData = [];

    if (period === "year") {
        for (let i = 11; i >= 0; i--) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            labels.push(
                date.toLocaleDateString("en-US", {
                    month: "short"
                })
            );

            const monthTransactions = transactions.filter(transaction => {
                const transactionDate = new Date(transaction.date);

                return (
                    transactionDate.getMonth() === date.getMonth() &&
                    transactionDate.getFullYear() === date.getFullYear()
                );
            });

            const income = monthTransactions
                .filter(transaction => transaction.type === "income")
                .reduce((sum, transaction) => {
                    return sum + (Number(transaction.amount) || 0);
                }, 0);

            const expense = monthTransactions
                .filter(transaction => transaction.type === "expense")
                .reduce((sum, transaction) => {
                    return sum + (Number(transaction.amount) || 0);
                }, 0);

            incomeData.push(income);
            expenseData.push(expense);
        }
    } else {
        const days = period === "month" ? 30 : 7;

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() - i);

            labels.push(
                date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric"
                })
            );

            const dayTransactions = transactions.filter(transaction => {
                const transactionDate = new Date(transaction.date);

                return (
                    transactionDate.getFullYear() === date.getFullYear() &&
                    transactionDate.getMonth() === date.getMonth() &&
                    transactionDate.getDate() === date.getDate()
                );
            });

            const income = dayTransactions
                .filter(transaction => transaction.type === "income")
                .reduce((sum, transaction) => {
                    return sum + (Number(transaction.amount) || 0);
                }, 0);

            const expense = dayTransactions
                .filter(transaction => transaction.type === "expense")
                .reduce((sum, transaction) => {
                    return sum + (Number(transaction.amount) || 0);
                }, 0);

            incomeData.push(income);
            expenseData.push(expense);
        }
    }

    if (dashboardChart) {
        dashboardChart.destroy();
    }

    dashboardChart = new Chart(canvas, {
        type: "line",

        data: {
            labels,

            datasets: [
                {
                    label: "Income",
                    data: incomeData,
                    borderColor: "#36d99b",
                    backgroundColor: "rgba(54, 217, 155, 0.10)",
                    fill: true,
                    tension: 0.4
                },
                {
                    label: "Expenses",
                    data: expenseData,
                    borderColor: "#ff7188",
                    backgroundColor: "rgba(255, 113, 136, 0.10)",
                    fill: true,
                    tension: 0.4
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    labels: {
                        color: "#9292a8",
                        usePointStyle: true
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#9292a8"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.04)"
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#9292a8"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.04)"
                    }
                }
            }
        }
    });
}

// Переключение периода графика
function initializeDashboardChartFilter() {
    const periodSelect = document.getElementById("chartPeriod");

    if (!periodSelect) return;

    periodSelect.addEventListener("change", updateDashboardChart);
}

// Запуск функций Dashboard
function initializeDashboard() {
    updateDashboardCards();
    updateDashboardOverview();
    updateRecentTransactions();

    initializeDashboardChartFilter();
    updateDashboardChart();
}

// Запускаем только на странице Dashboard
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("incomeExpenseChart")) {
        initializeDashboard();
    }
});


/* =========================================
   2. ANALYTICS JAVASCRIPT
========================================= */

// Получение транзакций
function getAnalyticsTransactions() {
    try {
        const data = localStorage.getItem("finance_transactions");
        const transactions = data ? JSON.parse(data) : [];

        return Array.isArray(transactions) ? transactions : [];
    } catch (error) {
        console.error("Analytics: loading error:", error);
        return [];
    }
}

// Получение настроек
function getAnalyticsSettings() {
    try {
        const data = localStorage.getItem("finance_settings");
        return data ? JSON.parse(data) : {};
    } catch (error) {
        console.error("Analytics: settings error:", error);
        return {};
    }
}

// Форматирование денежных сумм
function analyticsFormatMoney(amount) {
    const settings = getAnalyticsSettings();
    const currency = settings.currency || "USD";

    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    } catch (error) {
        return `${Number(amount || 0).toFixed(2)} ${currency}`;
    }
}

// Определение периода
function getAnalyticsDateRange(period) {
    const now = new Date();
    const start = new Date(now);

    if (period === "week") {
        start.setDate(now.getDate() - 6);
    } else if (period === "month") {
        start.setDate(now.getDate() - 29);
    } else if (period === "year") {
        start.setMonth(now.getMonth() - 11);
        start.setDate(1);
    } else {
        start.setDate(1);
        start.setMonth(0);
    }

    start.setHours(0, 0, 0, 0);

    return {
        start,
        end: now
    };
}

// Фильтрация транзакций по периоду
function filterAnalyticsTransactions(transactions, period) {
    const range = getAnalyticsDateRange(period);

    return transactions.filter(transaction => {
        const date = new Date(transaction.date);

        return (
            !Number.isNaN(date.getTime()) &&
            date >= range.start &&
            date <= range.end
        );
    });
}

// Подсчёт финансовой статистики
function calculateAnalyticsTotals(transactions) {
    let income = 0;
    let expense = 0;

    transactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "income") {
            income += amount;
        } else if (transaction.type === "expense") {
            expense += amount;
        }
    });

    return {
        income,
        expense,
        savings: income - expense
    };
}

// Обновление карточек аналитики
function updateAnalyticsCards() {
    const transactions = getAnalyticsTransactions();

    const periodSelect = document.getElementById("analyticsPeriod");
    const period = periodSelect ? periodSelect.value : "month";

    const filteredTransactions = filterAnalyticsTransactions(
        transactions,
        period
    );

    const totals = calculateAnalyticsTotals(filteredTransactions);

    const incomeElement = document.getElementById("analyticsIncome");
    const expenseElement = document.getElementById("analyticsExpense");
    const savingsElement = document.getElementById("analyticsSavings");

    if (incomeElement) {
        incomeElement.textContent = analyticsFormatMoney(totals.income);
    }

    if (expenseElement) {
        expenseElement.textContent = analyticsFormatMoney(totals.expense);
    }

    if (savingsElement) {
        savingsElement.textContent = analyticsFormatMoney(totals.savings);
    }
}

// Основной график аналитики
let analyticsMainChart = null;

function updateAnalyticsMainChart() {
    const canvas = document.getElementById("analyticsMainChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const periodSelect = document.getElementById("analyticsPeriod");
    const period = periodSelect ? periodSelect.value : "month";

    const transactions = filterAnalyticsTransactions(
        getAnalyticsTransactions(),
        period
    );

    const labels = [];
    const incomeData = [];
    const expenseData = [];

    const now = new Date();

    if (period === "year") {
        for (let i = 11; i >= 0; i--) {
            const date = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            labels.push(
                date.toLocaleDateString("en-US", {
                    month: "short",
                    year: "2-digit"
                })
            );

            const monthTransactions = transactions.filter(transaction => {
                const transactionDate = new Date(transaction.date);

                return (
                    transactionDate.getMonth() === date.getMonth() &&
                    transactionDate.getFullYear() === date.getFullYear()
                );
            });

            incomeData.push(
                monthTransactions
                    .filter(transaction => transaction.type === "income")
                    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
            );

            expenseData.push(
                monthTransactions
                    .filter(transaction => transaction.type === "expense")
                    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
            );
        }
    } else {
        const days = period === "week" ? 7 : 30;

        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() - i);

            labels.push(
                date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric"
                })
            );

            const dayTransactions = transactions.filter(transaction => {
                const transactionDate = new Date(transaction.date);

                return (
                    transactionDate.getFullYear() === date.getFullYear() &&
                    transactionDate.getMonth() === date.getMonth() &&
                    transactionDate.getDate() === date.getDate()
                );
            });

            incomeData.push(
                dayTransactions
                    .filter(transaction => transaction.type === "income")
                    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
            );

            expenseData.push(
                dayTransactions
                    .filter(transaction => transaction.type === "expense")
                    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
            );
        }
    }

    if (analyticsMainChart) {
        analyticsMainChart.destroy();
    }

    analyticsMainChart = new Chart(canvas, {
        type: "line",

        data: {
            labels,

            datasets: [
                {
                    label: "Income",
                    data: incomeData,
                    borderColor: "#36d99b",
                    backgroundColor: "rgba(54, 217, 155, 0.12)",
                    fill: true,
                    tension: 0.4
                },
                {
                    label: "Expenses",
                    data: expenseData,
                    borderColor: "#ff7188",
                    backgroundColor: "rgba(255, 113, 136, 0.12)",
                    fill: true,
                    tension: 0.4
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    labels: {
                        color: "#9292a8",
                        usePointStyle: true
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#9292a8"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.04)"
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#9292a8"
                    },
                    grid: {
                        color: "rgba(255,255,255,0.04)"
                    }
                }
            }
        }
    });
}

// График расходов по категориям
let analyticsCategoryChart = null;

function updateAnalyticsCategoryChart() {
    const canvas = document.getElementById("categoryChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const periodSelect = document.getElementById("analyticsPeriod");
    const period = periodSelect ? periodSelect.value : "month";

    const transactions = filterAnalyticsTransactions(
        getAnalyticsTransactions(),
        period
    );

    const categoryTotals = {};

    transactions
        .filter(transaction => transaction.type === "expense")
        .forEach(transaction => {
            const category = transaction.category || "Other";
            const amount = Number(transaction.amount) || 0;

            categoryTotals[category] = (
                categoryTotals[category] || 0
            ) + amount;
        });

    const categories = Object.keys(categoryTotals);

    const values = categories.map(category => categoryTotals[category]);

    if (analyticsCategoryChart) {
        analyticsCategoryChart.destroy();
    }

    analyticsCategoryChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: categories,

            datasets: [
                {
                    data: values,

                    backgroundColor: [
                        "#9670ff",
                        "#36d99b",
                        "#ff7188",
                        "#48a9ff",
                        "#ffbd59",
                        "#bd83ff",
                        "#53d6d0",
                        "#f28c6b"
                    ],

                    borderWidth: 0,
                    hoverOffset: 8
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#9292a8",
                        padding: 18,
                        usePointStyle: true
                    }
                }
            }
        }
    });
}

// Список популярных категорий
function updateTopCategories() {
    const container = document.getElementById("topCategories");

    if (!container) return;

    const periodSelect = document.getElementById("analyticsPeriod");
    const period = periodSelect ? periodSelect.value : "month";

    const transactions = filterAnalyticsTransactions(
        getAnalyticsTransactions(),
        period
    );

    const categoryTotals = {};

    transactions
        .filter(transaction => transaction.type === "expense")
        .forEach(transaction => {
            const category = transaction.category || "Other";
            const amount = Number(transaction.amount) || 0;

            categoryTotals[category] = (
                categoryTotals[category] || 0
            ) + amount;
        });

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    container.innerHTML = "";

    if (categories.length === 0) {
        container.innerHTML = `
            <div class="transactions-empty-state">
                <i class="fa-solid fa-chart-pie"></i>
                <h3>No expense data</h3>
                <p>Your spending categories will appear here.</p>
            </div>
        `;

        return;
    }

    const totalExpenses = categories.reduce(
        (sum, item) => sum + item[1],
        0
    );

    categories.forEach(([category, amount]) => {
        const percentage = totalExpenses > 0
            ? (amount / totalExpenses) * 100
            : 0;

        const item = document.createElement("div");
        item.className = "top-category-item";

        const safeCategory = String(category).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

        item.innerHTML = `
            <div class="top-category-info">
                <span>${safeCategory}</span>
                <strong>${analyticsFormatMoney(amount)}</strong>
            </div>

            <div class="top-category-progress">
                <div
                    class="top-category-progress-fill"
                    style="width: ${percentage}%"
                ></div>
            </div>

            <small>${percentage.toFixed(1)}%</small>
        `;

        container.appendChild(item);
    });
}

// Обновление всей аналитики
function refreshAnalytics() {
    updateAnalyticsCards();
    updateAnalyticsMainChart();
    updateAnalyticsCategoryChart();
    updateTopCategories();
}

// Переключение периода
function initializeAnalyticsPeriod() {
    const periodSelect = document.getElementById("analyticsPeriod");

    if (!periodSelect) return;

    periodSelect.addEventListener("change", refreshAnalytics);
}

// Запуск Analytics
function initializeAnalytics() {
    initializeAnalyticsPeriod();
    refreshAnalytics();
}

// Запускаем только на странице Analytics
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("analyticsMainChart")) {
        initializeAnalytics();
    }
});


/* =========================================
   3. TRANSACTIONS JAVASCRIPT
========================================= */

// Получение транзакций
function getTransactionsData() {
    try {
        const data = localStorage.getItem("finance_transactions");
        const transactions = data ? JSON.parse(data) : [];

        return Array.isArray(transactions) ? transactions : [];
    } catch (error) {
        console.error("Transactions loading error:", error);
        return [];
    }
}

// Сохранение транзакций
function saveTransactionsData(transactions) {
    try {
        localStorage.setItem(
            "finance_transactions",
            JSON.stringify(transactions)
        );

        return true;
    } catch (error) {
        console.error("Transactions saving error:", error);
        alert("Could not save transactions.");
        return false;
    }
}

// Получение настроек
function getTransactionsSettings() {
    try {
        return JSON.parse(
            localStorage.getItem("finance_settings")
        ) || {};
    } catch (error) {
        return {};
    }
}

// Форматирование денег
function transactionsFormatMoney(amount) {
    const settings = getTransactionsSettings();
    const currency = settings.currency || "USD";

    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    } catch (error) {
        return `${Number(amount || 0).toFixed(2)} ${currency}`;
    }
}

// Безопасное отображение текста
function transactionsEscapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Форматирование даты
function transactionsFormatDate(dateValue) {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(date);
}

// Получение уникального ID
function createTransactionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// Обновление статистики
function updateTransactionSummary() {
    const transactions = getTransactionsData();

    let income = 0;
    let expense = 0;

    transactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "income") {
            income += amount;
        } else if (transaction.type === "expense") {
            expense += amount;
        }
    });

    const totalTransactions = document.getElementById("totalTransactions");
    const transactionsIncome = document.getElementById("transactionsIncome");
    const transactionsExpense = document.getElementById("transactionsExpense");

    if (totalTransactions) {
        totalTransactions.textContent = transactions.length;
    }

    if (transactionsIncome) {
        transactionsIncome.textContent = transactionsFormatMoney(income);
    }

    if (transactionsExpense) {
        transactionsExpense.textContent = transactionsFormatMoney(expense);
    }
}

// Получение отфильтрованных транзакций
function getFilteredTransactions() {
    const transactions = getTransactionsData();

    const searchInput = document.getElementById("transactionSearch");
    const typeFilter = document.getElementById("transactionTypeFilter");
    const categoryFilter = document.getElementById("transactionCategoryFilter");

    const searchValue = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const selectedType = typeFilter ? typeFilter.value : "all";
    const selectedCategory = categoryFilter ? categoryFilter.value : "all";

    return transactions.filter(transaction => {
        const title = String(transaction.title || "").toLowerCase();
        const category = String(transaction.category || "").toLowerCase();

        const matchesSearch =
            title.includes(searchValue) ||
            category.includes(searchValue);

        const matchesType =
            selectedType === "all" ||
            transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "all" ||
            transaction.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;
    });
}

// Отображение транзакций
function renderTransactions() {
    const tableBody = document.getElementById("transactionsTableBody");
    const emptyState = document.getElementById("transactionsEmpty");

    if (!tableBody) return;

    const transactions = getFilteredTransactions();

    tableBody.innerHTML = "";

    if (transactions.length === 0) {
        if (emptyState) {
            emptyState.style.display = "block";
        }

        return;
    }

    if (emptyState) {
        emptyState.style.display = "none";
    }

    const sortedTransactions = [...transactions].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });

    sortedTransactions.forEach(transaction => {
        const isIncome = transaction.type === "income";
        const amount = Number(transaction.amount) || 0;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <div class="transaction-name">
                    <div class="transaction-avatar">
                        <i class="fa-solid ${
                            isIncome ? "fa-arrow-down" : "fa-arrow-up"
                        }"></i>
                    </div>

                    <div>
                        <strong>${transactionsEscapeHTML(
                            transaction.title || "Transaction"
                        )}</strong>
                        <small>${transactionsEscapeHTML(
                            transaction.category || "Other"
                        )}</small>
                    </div>
                </div>
            </td>

            <td>
                ${transactionsEscapeHTML(transaction.category || "Other")}
            </td>

            <td>
                ${transactionsFormatDate(transaction.date)}
            </td>

            <td>
                <span class="transaction-type ${isIncome ? "income" : "expense"}">
                    ${isIncome ? "Income" : "Expense"}
                </span>
            </td>

            <td>
                <span class="transaction-amount ${isIncome ? "income" : "expense"}">
                    ${isIncome ? "+" : "-"}${transactionsFormatMoney(amount)}
                </span>
            </td>

            <td>
                <div class="transaction-actions">
                    <button
                        type="button"
                        class="edit-transaction-btn"
                        data-id="${transactionsEscapeHTML(transaction.id)}"
                        aria-label="Edit transaction"
                        title="Edit"
                    >
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button
                        type="button"
                        class="delete-transaction-btn"
                        data-id="${transactionsEscapeHTML(transaction.id)}"
                        aria-label="Delete transaction"
                        title="Delete"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        `;

        tableBody.appendChild(row);
    });
}

// Создание формы добавления и редактирования
function openTransactionForm(transaction = null) {
    const isEditing = transaction !== null;

    const overlay = document.createElement("div");
    overlay.className = "transaction-modal-overlay";

    overlay.innerHTML = `
        <div class="transaction-modal">
            <div class="transaction-modal-header">
                <h2>${isEditing ? "Edit Transaction" : "Add Transaction"}</h2>

                <button type="button" class="close-transaction-modal">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <form id="transactionForm">

                <div class="transaction-form-field">
                    <label for="transactionTitle">Title</label>
                    <input
                        type="text"
                        id="transactionTitle"
                        placeholder="Enter transaction title"
                        maxlength="80"
                        required
                    >
                </div>

                <div class="transaction-form-field">
                    <label for="transactionAmount">Amount</label>
                    <input
                        type="number"
                        id="transactionAmount"
                        placeholder="Enter amount"
                        min="0.01"
                        step="0.01"
                        required
                    >
                </div>

                <div class="transaction-form-field">
                    <label for="transactionType">Type</label>
                    <select id="transactionType" required>
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                    </select>
                </div>

                <div class="transaction-form-field">
                    <label for="transactionCategory">Category</label>
                    <select id="transactionCategory" required>
                        <option value="">Select category</option>
                        <option value="Food">Food</option>
                        <option value="Shopping">Shopping</option>
                        <option value="Transport">Transport</option>
                        <option value="Bills">Bills</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Health">Health</option>
                        <option value="Salary">Salary</option>
                        <option value="Business">Business</option>
                        <option value="Investment">Investment</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div class="transaction-form-field">
                    <label for="transactionDate">Date</label>
                    <input
                        type="date"
                        id="transactionDate"
                        required
                    >
                </div>

                <div class="transaction-modal-actions">
                    <button type="button" class="cancel-transaction-btn">
                        Cancel
                    </button>

                    <button type="submit" class="save-transaction-btn">
                        ${isEditing ? "Save Changes" : "Add Transaction"}
                    </button>
                </div>

            </form>
        </div>
    `;

    document.body.appendChild(overlay);

    const form = overlay.querySelector("#transactionForm");

    const titleInput = overlay.querySelector("#transactionTitle");
    const amountInput = overlay.querySelector("#transactionAmount");
    const typeInput = overlay.querySelector("#transactionType");
    const categoryInput = overlay.querySelector("#transactionCategory");
    const dateInput = overlay.querySelector("#transactionDate");

    if (isEditing) {
        titleInput.value = transaction.title || "";
        amountInput.value = transaction.amount;
        typeInput.value = transaction.type;
        categoryInput.value = transaction.category;
        dateInput.value = transaction.date;
    } else {
        dateInput.value = new Date().toLocaleDateString("en-CA");
    }

    function closeModal() {
        overlay.remove();
    }

    overlay.querySelector(".close-transaction-modal")
        .addEventListener("click", closeModal);

    overlay.querySelector(".cancel-transaction-btn")
        .addEventListener("click", closeModal);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            closeModal();
        }
    });

    form.addEventListener("submit", event => {
        event.preventDefault();

        const title = titleInput.value.trim();
        const amount = Number(amountInput.value);
        const type = typeInput.value;
        const category = categoryInput.value;
        const date = dateInput.value;

        if (!title || !Number.isFinite(amount) || amount <= 0 || !category || !date) {
            alert("Please fill in all fields correctly.");
            return;
        }

        const transactions = getTransactionsData();

        if (isEditing) {
            const index = transactions.findIndex(item => {
                return String(item.id) === String(transaction.id);
            });

            if (index === -1) {
                alert("Transaction not found.");
                closeModal();
                return;
            }

            transactions[index] = {
                ...transactions[index],
                title,
                amount,
                type,
                category,
                date
            };
        } else {
            transactions.push({
                id: createTransactionId(),
                title,
                amount,
                type,
                category,
                date
            });
        }

        if (saveTransactionsData(transactions)) {
            closeModal();
            refreshTransactionsPage();
        }
    });

    titleInput.focus();
}

// Удаление транзакции
function deleteTransaction(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    const transactions = getTransactionsData();

    const updatedTransactions = transactions.filter(transaction => {
        return String(transaction.id) !== String(id);
    });

    if (updatedTransactions.length === transactions.length) {
        alert("Transaction not found.");
        return;
    }

    if (saveTransactionsData(updatedTransactions)) {
        refreshTransactionsPage();
    }
}

// Обновление страницы Transactions
function refreshTransactionsPage() {
    updateTransactionSummary();
    renderTransactions();
}

// События кнопок, поиска и фильтров
function initializeTransactionsEvents() {
    const addButton = document.getElementById("addTransactionBtn");
    const searchInput = document.getElementById("transactionSearch");
    const typeFilter = document.getElementById("transactionTypeFilter");
    const categoryFilter = document.getElementById("transactionCategoryFilter");
    const tableBody = document.getElementById("transactionsTableBody");

    if (addButton) {
        addButton.addEventListener("click", () => {
            openTransactionForm();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", renderTransactions);
    }

    if (typeFilter) {
        typeFilter.addEventListener("change", renderTransactions);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", renderTransactions);
    }

    if (tableBody) {
        tableBody.addEventListener("click", event => {
            const editButton = event.target.closest(".edit-transaction-btn");
            const deleteButton = event.target.closest(".delete-transaction-btn");

            if (editButton) {
                const id = editButton.dataset.id;

                const transaction = getTransactionsData().find(item => {
                    return String(item.id) === String(id);
                });

                if (transaction) {
                    openTransactionForm(transaction);
                }
            }

            if (deleteButton) {
                deleteTransaction(deleteButton.dataset.id);
            }
        });
    }
}

// Запуск страницы Transactions
function initializeTransactions() {
    updateTransactionSummary();
    renderTransactions();
    initializeTransactionsEvents();
}

// Запускаем только на странице Transactions
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("transactionsTableBody")) {
        initializeTransactions();
    }
});


// ==========================================
// BUDGET PAGE
// ==========================================

// Get budget data from localStorage
function getBudgetRecords() {
    try {
        const data = JSON.parse(localStorage.getItem("finance_budgets"));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Error loading budgets:", error);
        return [];
    }
}

// Save budget data
function saveBudgetRecords(budgets) {
    localStorage.setItem("finance_budgets", JSON.stringify(budgets));
}

// Get transactions
function getBudgetTransactions() {
    try {
        const data = JSON.parse(localStorage.getItem("finance_transactions"));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Error loading transactions:", error);
        return [];
    }
}

// Get settings
function getBudgetSettings() {
    try {
        return JSON.parse(localStorage.getItem("finance_settings")) || {};
    } catch (error) {
        return {};
    }
}

// Format money
function budgetFormatMoney(amount) {
    const settings = getBudgetSettings();
    const currency = settings.currency || "USD";

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency
    }).format(Number(amount) || 0);
}

// Escape HTML
function budgetEscapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// Create unique ID
function createBudgetId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "budget-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
}

// Get selected period
function getBudgetPeriod() {
    const periodElement = document.getElementById("budgetPeriod");
    const selectedPeriod = periodElement ? periodElement.value.toLowerCase() : "monthly";

    if (selectedPeriod.includes("week")) {
        return "week";
    }

    if (selectedPeriod.includes("year")) {
        return "year";
    }

    return "month";
}

// Check if transaction belongs to selected period
function isBudgetTransactionInPeriod(dateValue, period) {
    if (!dateValue) return false;

    const transactionDate = new Date(dateValue);

    if (isNaN(transactionDate.getTime())) return false;

    const today = new Date();
    const startDate = new Date(today);
    const endDate = new Date(today);

    if (period === "week") {
        const day = today.getDay();
        const difference = day === 0 ? 6 : day - 1;

        startDate.setDate(today.getDate() - difference);
        startDate.setHours(0, 0, 0, 0);

        endDate.setHours(23, 59, 59, 999);
    } else if (period === "year") {
        startDate.setMonth(0, 1);
        startDate.setHours(0, 0, 0, 0);

        endDate.setHours(23, 59, 59, 999);
    } else {
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);

        endDate.setHours(23, 59, 59, 999);
    }

    return transactionDate >= startDate && transactionDate <= endDate;
}

// Get expenses for selected period
function getBudgetExpenses() {
    const transactions = getBudgetTransactions();
    const period = getBudgetPeriod();

    return transactions.filter(function (transaction) {
        return (
            transaction.type === "expense" &&
            isBudgetTransactionInPeriod(transaction.date, period)
        );
    });
}

// Calculate expenses for a category
function getBudgetCategorySpent(category) {
    const expenses = getBudgetExpenses();

    return expenses
        .filter(function (transaction) {
            return transaction.category === category;
        })
        .reduce(function (total, transaction) {
            return total + (Number(transaction.amount) || 0);
        }, 0);
}

// Update summary cards
function updateBudgetSummary() {
    const budgets = getBudgetRecords();

    const totalBudget = budgets.reduce(function (total, budget) {
        return total + (Number(budget.amount) || 0);
    }, 0);

    const totalSpent = getBudgetExpenses().reduce(function (total, transaction) {
        return total + (Number(transaction.amount) || 0);
    }, 0);

    const remaining = totalBudget - totalSpent;

    const percentage = totalBudget > 0
        ? Math.min((totalSpent / totalBudget) * 100, 100)
        : 0;

    const totalBudgetElement = document.getElementById("totalBudget");
    const totalSpentElement = document.getElementById("totalSpent");
    const remainingElement = document.getElementById("remainingBudget");
    const percentageElement = document.getElementById("budgetPercentage");
    const progressFill = document.getElementById("budgetProgressFill");
    const progressText = document.getElementById("budgetProgressText");

    if (totalBudgetElement) {
        totalBudgetElement.textContent = budgetFormatMoney(totalBudget);
    }

    if (totalSpentElement) {
        totalSpentElement.textContent = budgetFormatMoney(totalSpent);
    }

    if (remainingElement) {
        remainingElement.textContent = budgetFormatMoney(remaining);
        remainingElement.style.color = remaining < 0 ? "#ef4444" : "";
    }

    if (percentageElement) {
        percentageElement.textContent = Math.round(percentage) + "%";
    }

    if (progressFill) {
        progressFill.style.width = percentage + "%";
    }

    if (progressText) {
        progressText.textContent = Math.round(percentage) + "% of your budget used";
    }
}

// Render category budgets
function renderCategoryBudgets() {
    const list = document.getElementById("categoryBudgetList");
    const emptyState = document.getElementById("budgetEmpty");

    if (!list) return;

    const budgets = getBudgetRecords();

    if (budgets.length === 0) {
        list.innerHTML = "";

        if (emptyState) {
            emptyState.style.display = "block";
        }

        return;
    }

    if (emptyState) {
        emptyState.style.display = "none";
    }

    list.innerHTML = budgets.map(function (budget) {
        const spent = getBudgetCategorySpent(budget.category);
        const limit = Number(budget.amount) || 0;

        const percentage = limit > 0
            ? (spent / limit) * 100
            : 0;

        const progress = Math.min(percentage, 100);

        let statusClass = "";

        if (percentage >= 100) {
            statusClass = "danger";
        } else if (percentage >= 75) {
            statusClass = "warning";
        }

        return `
            <div class="category-budget-item">
                <div class="category-budget-top">
                    <div class="category-budget-info">
                        <div class="category-budget-icon">
                            <i class="fa-solid fa-wallet"></i>
                        </div>

                        <div>
                            <h4>${budgetEscapeHTML(budget.category)}</h4>
                            <p>${budgetFormatMoney(spent)} spent of ${budgetFormatMoney(limit)}</p>
                        </div>
                    </div>

                    <div class="category-budget-amount">
                        <span>${Math.round(percentage)}%</span>
                    </div>
                </div>

                <div class="category-budget-progress">
                    <div
                        class="category-budget-progress-fill ${statusClass}"
                        style="width: ${progress}%"
                    ></div>
                </div>

                <div class="category-budget-actions">
                    <button
                        type="button"
                        class="edit-budget-btn"
                        data-id="${budgetEscapeHTML(budget.id)}"
                    >
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>

                    <button
                        type="button"
                        class="delete-budget-btn"
                        data-id="${budgetEscapeHTML(budget.id)}"
                    >
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

// Refresh budget page
function refreshBudgetPage() {
    updateBudgetSummary();
    renderCategoryBudgets();
}

// Open budget form
function openBudgetForm(budget = null) {
    const oldModal = document.querySelector(".budget-modal-overlay");

    if (oldModal) {
        oldModal.remove();
    }

    const isEditing = budget !== null;

    const modal = document.createElement("div");
    modal.className = "budget-modal-overlay";

    modal.innerHTML = `
        <div class="budget-modal">
            <div class="budget-modal-header">
                <h2>${isEditing ? "Edit Budget" : "Add New Budget"}</h2>

                <button type="button" class="close-budget-modal">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <form id="budgetForm">
                <div class="budget-form-field">
                    <label for="budgetCategoryInput">Category</label>

                    <select id="budgetCategoryInput" required>
                        <option value="">Select category</option>
                        <option value="Food">Food</option>
                        <option value="Shopping">Shopping</option>
                        <option value="Transport">Transport</option>
                        <option value="Bills">Bills</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Health">Health</option>
                        <option value="Salary">Salary</option>
                        <option value="Business">Business</option>
                        <option value="Investment">Investment</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div class="budget-form-field">
                    <label for="budgetAmountInput">Budget Amount</label>

                    <input
                        type="number"
                        id="budgetAmountInput"
                        min="0.01"
                        step="0.01"
                        placeholder="Enter amount"
                        required
                    >
                </div>

                <div class="budget-modal-actions">
                    <button type="button" class="cancel-budget-btn">
                        Cancel
                    </button>

                    <button type="submit" class="save-budget-btn">
                        ${isEditing ? "Save Changes" : "Add Budget"}
                    </button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(modal);

    const categoryInput = modal.querySelector("#budgetCategoryInput");
    const amountInput = modal.querySelector("#budgetAmountInput");
    const form = modal.querySelector("#budgetForm");

    if (isEditing) {
        categoryInput.value = budget.category;
        amountInput.value = budget.amount;
    }

    function closeModal() {
        modal.remove();
    }

    modal.querySelector(".close-budget-modal").addEventListener("click", closeModal);
    modal.querySelector(".cancel-budget-btn").addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const category = categoryInput.value;
        const amount = Number(amountInput.value);

        if (!category || !Number.isFinite(amount) || amount <= 0) {
            alert("Please enter a valid category and budget amount.");
            return;
        }

        const budgets = getBudgetRecords();

        const duplicate = budgets.some(function (item) {
            return (
                item.category.toLowerCase() === category.toLowerCase() &&
                item.id !== (budget ? budget.id : null)
            );
        });

        if (duplicate) {
            alert("A budget for this category already exists. Please edit it instead.");
            return;
        }

        if (isEditing) {
            const index = budgets.findIndex(function (item) {
                return item.id === budget.id;
            });

            if (index !== -1) {
                budgets[index] = {
                    ...budgets[index],
                    category: category,
                    amount: amount
                };
            }
        } else {
            budgets.push({
                id: createBudgetId(),
                category: category,
                amount: amount
            });
        }

        saveBudgetRecords(budgets);
        closeModal();
        refreshBudgetPage();
    });
}

// Delete budget
function deleteBudget(id) {
    const confirmed = confirm("Are you sure you want to delete this budget?");

    if (!confirmed) return;

    const budgets = getBudgetRecords().filter(function (budget) {
        return budget.id !== id;
    });

    saveBudgetRecords(budgets);
    refreshBudgetPage();
}

// Initialize budget events
function initializeBudgetEvents() {
    const addBudgetBtn = document.getElementById("addBudgetBtn");
    const periodSelect = document.getElementById("budgetPeriod");
    const list = document.getElementById("categoryBudgetList");

    if (addBudgetBtn) {
        addBudgetBtn.addEventListener("click", function () {
            openBudgetForm();
        });
    }

    if (periodSelect) {
        periodSelect.addEventListener("change", refreshBudgetPage);
    }

    if (list) {
        list.addEventListener("click", function (event) {
            const editButton = event.target.closest(".edit-budget-btn");
            const deleteButton = event.target.closest(".delete-budget-btn");

            if (editButton) {
                const id = editButton.dataset.id;

                const budget = getBudgetRecords().find(function (item) {
                    return item.id === id;
                });

                if (budget) {
                    openBudgetForm(budget);
                }
            }

            if (deleteButton) {
                deleteBudget(deleteButton.dataset.id);
            }
        });
    }
}

// Initialize budget page
function initializeBudget() {
    initializeBudgetEvents();
    refreshBudgetPage();
}

document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("categoryBudgetList")) {
        initializeBudget();
    }
});


// ==========================================
// SAVINGS PAGE
// ==========================================

// Get savings goals
function getSavingsGoals() {
    try {
        const data = JSON.parse(localStorage.getItem("finance_savings"));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Error loading savings:", error);
        return [];
    }
}

// Save savings goals
function saveSavingsGoals(goals) {
    localStorage.setItem("finance_savings", JSON.stringify(goals));
}

// Get settings
function getSavingsSettings() {
    try {
        return JSON.parse(localStorage.getItem("finance_settings")) || {};
    } catch (error) {
        return {};
    }
}

// Format money
function savingsFormatMoney(amount) {
    const settings = getSavingsSettings();
    const currency = settings.currency || "USD";

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency
    }).format(Number(amount) || 0);
}

// Escape HTML
function savingsEscapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// Create unique ID
function createSavingsId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "saving-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
}

// Calculate goal progress
function calculateSavingsProgress(goal) {
    const target = Number(goal.target) || 0;
    const current = Number(goal.current) || 0;

    if (target <= 0) return 0;

    return Math.min((current / target) * 100, 100);
}

// Update summary cards
function updateSavingsSummary() {
    const goals = getSavingsGoals();

    const totalSavings = goals.reduce(function (total, goal) {
        return total + (Number(goal.current) || 0);
    }, 0);

    const activeGoals = goals.filter(function (goal) {
        return Number(goal.current) < Number(goal.target);
    }).length;

    const completedGoals = goals.filter(function (goal) {
        return Number(goal.current) >= Number(goal.target);
    }).length;

    const totalSavingsElement = document.getElementById("totalSavings");
    const activeGoalsElement = document.getElementById("activeGoals");
    const completedGoalsElement = document.getElementById("completedGoals");

    if (totalSavingsElement) {
        totalSavingsElement.textContent = savingsFormatMoney(totalSavings);
    }

    if (activeGoalsElement) {
        activeGoalsElement.textContent = activeGoals;
    }

    if (completedGoalsElement) {
        completedGoalsElement.textContent = completedGoals;
    }
}

// Format deadline
function formatSavingsDeadline(dateValue) {
    if (!dateValue) return "No deadline";

    const date = new Date(dateValue + "T00:00:00");

    if (isNaN(date.getTime())) return "No deadline";

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

// Render savings goals
function renderSavingsGoals() {
    const list = document.getElementById("savingsGoalsList");
    const emptyState = document.getElementById("savingsEmpty");

    if (!list) return;

    const goals = getSavingsGoals();

    if (goals.length === 0) {
        list.innerHTML = "";

        if (emptyState) {
            emptyState.style.display = "block";
        }

        return;
    }

    if (emptyState) {
        emptyState.style.display = "none";
    }

    list.innerHTML = goals.map(function (goal) {
        const current = Number(goal.current) || 0;
        const target = Number(goal.target) || 0;

        const percentage = calculateSavingsProgress(goal);
        const completed = current >= target;

        const statusClass = completed ? "completed" : "active";
        const statusText = completed ? "Completed" : "In Progress";

        return `
            <div class="savings-goal-item">

                <div class="savings-goal-header">

                    <div class="savings-goal-info">

                        <div class="savings-goal-icon">
                            <i class="fa-solid fa-piggy-bank"></i>
                        </div>

                        <div>
                            <h3>${savingsEscapeHTML(goal.name)}</h3>
                            <p>${savingsEscapeHTML(goal.category || "Personal")}</p>
                        </div>

                    </div>

                    <span class="savings-goal-status ${statusClass}">
                        ${statusText}
                    </span>

                </div>

                <div class="savings-goal-amounts">

                    <div class="savings-goal-current">
                        <span>Saved</span>
                        <h4>${savingsFormatMoney(current)}</h4>
                    </div>

                    <div class="savings-goal-target">
                        <span>Target</span>
                        <h4>${savingsFormatMoney(target)}</h4>
                    </div>

                </div>

                <div class="savings-goal-progress">

                    <div
                        class="savings-goal-progress-fill"
                        style="width: ${percentage}%"
                    ></div>

                </div>

                <div class="savings-goal-footer">

                    <span class="savings-goal-percentage">
                        ${Math.round(percentage)}% completed
                    </span>

                    <span class="savings-goal-deadline">
                        <i class="fa-regular fa-calendar"></i>
                        ${formatSavingsDeadline(goal.deadline)}
                    </span>

                </div>

                <div class="savings-goal-actions">

                    <button
                        type="button"
                        class="add-savings-money-btn"
                        data-id="${savingsEscapeHTML(goal.id)}"
                        ${completed ? "disabled" : ""}
                    >
                        <i class="fa-solid fa-plus"></i> Add Money
                    </button>

                    <button
                        type="button"
                        class="edit-savings-goal-btn"
                        data-id="${savingsEscapeHTML(goal.id)}"
                    >
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>

                    <button
                        type="button"
                        class="delete-savings-goal-btn"
                        data-id="${savingsEscapeHTML(goal.id)}"
                    >
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>

                </div>

            </div>
        `;
    }).join("");
}

// Refresh savings page
function refreshSavingsPage() {
    updateSavingsSummary();
    renderSavingsGoals();
}

// Open goal form
function openSavingsGoalForm(goal = null) {
    const oldModal = document.querySelector(".savings-modal-overlay");

    if (oldModal) {
        oldModal.remove();
    }

    const isEditing = goal !== null;

    const modal = document.createElement("div");
    modal.className = "savings-modal-overlay";

    modal.innerHTML = `
        <div class="savings-modal">

            <div class="savings-modal-header">

                <h2>${isEditing ? "Edit Savings Goal" : "Create Savings Goal"}</h2>

                <button type="button" class="close-savings-modal">
                    <i class="fa-solid fa-xmark"></i>
                </button>

            </div>

            <form id="savingsGoalForm">

                <div class="savings-form-field">
                    <label for="savingsGoalName">Goal Name</label>

                    <input
                        type="text"
                        id="savingsGoalName"
                        placeholder="Example: New Laptop"
                        maxlength="60"
                        required
                    >
                </div>

                <div class="savings-form-field">
                    <label for="savingsGoalCategory">Category</label>

                    <select id="savingsGoalCategory" required>
                        <option value="Personal">Personal</option>
                        <option value="Technology">Technology</option>
                        <option value="Travel">Travel</option>
                        <option value="Education">Education</option>
                        <option value="Emergency">Emergency Fund</option>
                        <option value="Other">Other</option>
                    </select>
                </div>

                <div class="savings-form-field">
                    <label for="savingsGoalTarget">Target Amount</label>

                    <input
                        type="number"
                        id="savingsGoalTarget"
                        min="0.01"
                        step="0.01"
                        placeholder="Enter target amount"
                        required
                    >
                </div>

                <div class="savings-form-field">
                    <label for="savingsGoalCurrent">Current Savings</label>

                    <input
                        type="number"
                        id="savingsGoalCurrent"
                        min="0"
                        step="0.01"
                        value="0"
                        required
                    >
                </div>

                <div class="savings-form-field">
                    <label for="savingsGoalDeadline">Deadline</label>

                    <input
                        type="date"
                        id="savingsGoalDeadline"
                    >
                </div>

                <div class="savings-modal-actions">

                    <button type="button" class="cancel-savings-btn">
                        Cancel
                    </button>

                    <button type="submit" class="save-savings-btn">
                        ${isEditing ? "Save Changes" : "Create Goal"}
                    </button>

                </div>

            </form>

        </div>
    `;

    document.body.appendChild(modal);

    const nameInput = modal.querySelector("#savingsGoalName");
    const categoryInput = modal.querySelector("#savingsGoalCategory");
    const targetInput = modal.querySelector("#savingsGoalTarget");
    const currentInput = modal.querySelector("#savingsGoalCurrent");
    const deadlineInput = modal.querySelector("#savingsGoalDeadline");
    const form = modal.querySelector("#savingsGoalForm");

    if (isEditing) {
        nameInput.value = goal.name;
        categoryInput.value = goal.category || "Personal";
        targetInput.value = goal.target;
        currentInput.value = goal.current;
        deadlineInput.value = goal.deadline || "";
    }

    function closeModal() {
        modal.remove();
    }

    modal.querySelector(".close-savings-modal").addEventListener("click", closeModal);
    modal.querySelector(".cancel-savings-btn").addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = nameInput.value.trim();
        const category = categoryInput.value;
        const target = Number(targetInput.value);
        const current = Number(currentInput.value);
        const deadline = deadlineInput.value;

        if (
            !name ||
            !Number.isFinite(target) ||
            !Number.isFinite(current) ||
            target <= 0 ||
            current < 0
        ) {
            alert("Please enter valid savings goal information.");
            return;
        }

        const goals = getSavingsGoals();

        if (isEditing) {
            const index = goals.findIndex(function (item) {
                return item.id === goal.id;
            });

            if (index !== -1) {
                goals[index] = {
                    ...goals[index],
                    name: name,
                    category: category,
                    target: target,
                    current: current,
                    deadline: deadline
                };
            }
        } else {
            goals.push({
                id: createSavingsId(),
                name: name,
                category: category,
                target: target,
                current: current,
                deadline: deadline
            });
        }

        saveSavingsGoals(goals);
        closeModal();
        refreshSavingsPage();
    });
}

// Add money to a savings goal
function addMoneyToSavingsGoal(id) {
    const goals = getSavingsGoals();

    const goal = goals.find(function (item) {
        return item.id === id;
    });

    if (!goal) return;

    const remaining = Number(goal.target) - Number(goal.current);

    if (remaining <= 0) return;

    const amountInput = prompt(
        "How much money would you like to add?\nRemaining: " +
        savingsFormatMoney(remaining)
    );

    if (amountInput === null) return;

    const amount = Number(amountInput);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    goal.current = Math.min(
        Number(goal.current) + amount,
        Number(goal.target)
    );

    saveSavingsGoals(goals);
    refreshSavingsPage();
}

// Delete savings goal
function deleteSavingsGoal(id) {
    const confirmed = confirm("Are you sure you want to delete this savings goal?");

    if (!confirmed) return;

    const goals = getSavingsGoals().filter(function (goal) {
        return goal.id !== id;
    });

    saveSavingsGoals(goals);
    refreshSavingsPage();
}

// Initialize savings events
function initializeSavingsEvents() {
    const addGoalBtn = document.getElementById("addGoalBtn");
    const list = document.getElementById("savingsGoalsList");

    if (addGoalBtn) {
        addGoalBtn.addEventListener("click", function () {
            openSavingsGoalForm();
        });
    }

    if (list) {
        list.addEventListener("click", function (event) {
            const addButton = event.target.closest(".add-savings-money-btn");
            const editButton = event.target.closest(".edit-savings-goal-btn");
            const deleteButton = event.target.closest(".delete-savings-goal-btn");

            if (addButton && !addButton.disabled) {
                addMoneyToSavingsGoal(addButton.dataset.id);
            }

            if (editButton) {
                const goal = getSavingsGoals().find(function (item) {
                    return item.id === editButton.dataset.id;
                });

                if (goal) {
                    openSavingsGoalForm(goal);
                }
            }

            if (deleteButton) {
                deleteSavingsGoal(deleteButton.dataset.id);
            }
        });
    }
}

// Initialize savings page
function initializeSavings() {
    initializeSavingsEvents();
    refreshSavingsPage();
}

document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("savingsGoalsList")) {
        initializeSavings();
    }
});


// ==========================================
// SETTINGS PAGE
// ==========================================

// Default settings
const defaultFinanceSettings = {
    name: "",
    email: "",
    currency: "USD",
    dateFormat: "MM/DD/YYYY",
    theme: "dark",
    transactionAlerts: true,
    budgetAlerts: true,
    savingsReminders: true
};

// Get settings
function getFinanceSettings() {
    try {
        const savedSettings = JSON.parse(
            localStorage.getItem("finance_settings")
        );

        return {
            ...defaultFinanceSettings,
            ...(savedSettings && typeof savedSettings === "object"
                ? savedSettings
                : {})
        };
    } catch (error) {
        console.error("Error loading settings:", error);
        return { ...defaultFinanceSettings };
    }
}

// Save settings
function saveFinanceSettings(settings) {
    localStorage.setItem(
        "finance_settings",
        JSON.stringify(settings)
    );
}

// Apply theme
function applyFinanceTheme(theme) {
    document.documentElement.dataset.theme = theme || "dark";
}

// Load settings into page
function loadFinanceSettings() {
    const settings = getFinanceSettings();

    const profileName = document.getElementById("profileName");
    const userName = document.getElementById("userName");
    const userEmail = document.getElementById("userEmail");

    const currencySelect = document.getElementById("currencySelect");
    const dateFormatSelect = document.getElementById("dateFormatSelect");
    const themeSelect = document.getElementById("themeSelect");

    const transactionAlerts = document.getElementById("transactionAlerts");
    const budgetAlerts = document.getElementById("budgetAlerts");
    const savingsReminders = document.getElementById("savingsReminders");

    if (profileName) {
        profileName.value = settings.name;
    }

    if (userName) {
        if ("value" in userName) {
            userName.value = settings.name;
        } else {
            userName.textContent = settings.name || "Your Name";
        }
    }

    if (userEmail) {
        if ("value" in userEmail) {
            userEmail.value = settings.email;
        } else {
            userEmail.textContent = settings.email || "your@email.com";
        }
    }

    if (currencySelect) {
        currencySelect.value = settings.currency;
    }

    if (dateFormatSelect) {
        dateFormatSelect.value = settings.dateFormat;
    }

    if (themeSelect) {
        themeSelect.value = settings.theme;
    }

    if (transactionAlerts) {
        transactionAlerts.checked = settings.transactionAlerts;
    }

    if (budgetAlerts) {
        budgetAlerts.checked = settings.budgetAlerts;
    }

    if (savingsReminders) {
        savingsReminders.checked = settings.savingsReminders;
    }

    applyFinanceTheme(settings.theme);
}

// Save profile
function saveFinanceProfile() {
    const settings = getFinanceSettings();

    const profileName = document.getElementById("profileName");
    const userEmail = document.getElementById("userEmail");

    if (profileName) {
        settings.name = profileName.value.trim();
    }

    if (userEmail && "value" in userEmail) {
        settings.email = userEmail.value.trim();
    }

    saveFinanceSettings(settings);

    const userName = document.getElementById("userName");

    if (userName) {
        if ("value" in userName) {
            userName.value = settings.name;
        } else {
            userName.textContent = settings.name || "Your Name";
        }
    }

    alert("Profile saved successfully!");
}

// Save general preferences
function saveFinancePreferences() {
    const settings = getFinanceSettings();

    const currencySelect = document.getElementById("currencySelect");
    const dateFormatSelect = document.getElementById("dateFormatSelect");
    const themeSelect = document.getElementById("themeSelect");

    const transactionAlerts = document.getElementById("transactionAlerts");
    const budgetAlerts = document.getElementById("budgetAlerts");
    const savingsReminders = document.getElementById("savingsReminders");

    if (currencySelect) {
        settings.currency = currencySelect.value;
    }

    if (dateFormatSelect) {
        settings.dateFormat = dateFormatSelect.value;
    }

    if (themeSelect) {
        settings.theme = themeSelect.value;
    }

    if (transactionAlerts) {
        settings.transactionAlerts = transactionAlerts.checked;
    }

    if (budgetAlerts) {
        settings.budgetAlerts = budgetAlerts.checked;
    }

    if (savingsReminders) {
        settings.savingsReminders = savingsReminders.checked;
    }

    saveFinanceSettings(settings);
    applyFinanceTheme(settings.theme);
}

// Initialize settings events
function initializeFinanceSettingsEvents() {
    const saveProfileBtn = document.getElementById("saveProfileBtn");

    const preferenceElements = [
        "currencySelect",
        "dateFormatSelect",
        "themeSelect",
        "transactionAlerts",
        "budgetAlerts",
        "savingsReminders"
    ];

    if (saveProfileBtn) {
        saveProfileBtn.addEventListener("click", saveFinanceProfile);
    }

    preferenceElements.forEach(function (id) {
        const element = document.getElementById(id);

        if (element) {
            element.addEventListener("change", saveFinancePreferences);
        }
    });
}

// Initialize settings page
function initializeFinanceSettings() {
    loadFinanceSettings();
    initializeFinanceSettingsEvents();
}

document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("currencySelect")) {
        initializeFinanceSettings();
    }
});
