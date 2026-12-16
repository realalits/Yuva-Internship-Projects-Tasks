'use strict';

const $ = (selector) => document.querySelector(selector);
let dashboardData = null;
let amountAscending = false;

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
}).format(value);

function renderSummary(summary) {
  $('#revenueValue').textContent = money(summary.totalRevenue);
  $('#ordersValue').textContent = summary.totalOrders.toLocaleString('en-IN');
  $('#customersValue').textContent = summary.totalCustomers.toLocaleString('en-IN');
  $('#conversionValue').textContent = `${summary.conversionRate}%`;
  $('#revenueChange').textContent = `↑ ${summary.revenueChange}%`;
  $('#ordersChange').textContent = `↑ ${summary.ordersChange}%`;
}

function renderRevenueChart(months) {
  const max = Math.max(...months.map(item => item.revenue));
  const total = months.reduce((sum, item) => sum + item.revenue, 0);
  $('#chartTotal').textContent = money(total);
  const chart = $('#revenueChart');
  chart.replaceChildren();
  months.forEach(item => {
    const group = document.createElement('div');
    group.className = 'bar-group';
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = `${Math.max(5, item.revenue / max * 100)}%`;
    bar.title = `${item.month}: ${money(item.revenue)}`;
    const label = document.createElement('span');
    label.textContent = item.month;
    group.append(bar, label);
    chart.append(group);
  });
}

function renderCategories(categories) {
  const palette = ['#635bff', '#20a58a', '#f2a93b', '#e4779b'];
  let cursor = 0;
  const segments = categories.map((item, index) => {
    const start = cursor;
    cursor += item.share;
    return `${palette[index % palette.length]} ${start}% ${cursor}%`;
  });
  $('#donutChart').style.background = `conic-gradient(${segments.join(',')})`;
  const legend = $('#categoryLegend');
  legend.replaceChildren();
  categories.forEach((item, index) => {
    const li = document.createElement('li');
    const dot = document.createElement('i');
    dot.style.background = palette[index % palette.length];
    const name = document.createElement('span');
    name.textContent = item.name;
    const value = document.createElement('strong');
    value.textContent = `${item.share}%`;
    li.append(dot, name, value);
    legend.append(li);
  });
}

function statusClass(status) {
  return status.toLowerCase();
}

function renderOrders() {
  const query = $('#searchInput').value.trim().toLowerCase();
  const category = $('#categoryFilter').value;
  const status = $('#statusFilter').value;
  let orders = dashboardData.orders.filter(order => {
    const matchesQuery = [order.id, order.customer, order.product].some(value => value.toLowerCase().includes(query));
    return matchesQuery && (!category || order.category === category) && (!status || order.status === status);
  });
  if (amountAscending !== null) {
    orders.sort((a, b) => amountAscending ? a.amount - b.amount : b.amount - a.amount);
  }
  const body = $('#ordersBody');
  body.replaceChildren();
  if (!orders.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.textContent = 'No orders match your filters.';
    row.append(cell);
    body.append(row);
  } else {
    orders.forEach(order => {
      const row = document.createElement('tr');
      const values = [order.id, order.customer, order.product, new Date(`${order.date}T00:00:00`).toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'}), money(order.amount)];
      values.forEach(value => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      });
      const statusCell = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `status ${statusClass(order.status)}`;
      badge.textContent = order.status;
      statusCell.append(badge);
      row.append(statusCell);
      body.append(row);
    });
  }
  $('#resultCount').textContent = `Showing ${orders.length} of ${dashboardData.orders.length} orders`;
}

function populateCategoryFilter(categories) {
  categories.forEach(item => {
    const option = document.createElement('option');
    option.value = item.name;
    option.textContent = item.name;
    $('#categoryFilter').append(option);
  });
}

function exportCsv() {
  const headers = ['Order ID', 'Customer', 'Product', 'Category', 'Date', 'Amount (INR)', 'Status'];
  const rows = dashboardData.orders.map(order =>
    [order.id, order.customer, order.product, order.category, order.date, order.amount, order.status]
  );
  const csv = [headers, ...rows].map(row =>
    row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'northstar-orders.csv';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function initDashboard() {
  try {
    const response = await fetch('./data.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    dashboardData = await response.json();
    renderSummary(dashboardData.summary);
    renderRevenueChart(dashboardData.monthlyRevenue);
    renderCategories(dashboardData.categories);
    populateCategoryFilter(dashboardData.categories);
    renderOrders();
    $('#loadingMessage').hidden = true;
    $('#searchInput').addEventListener('input', renderOrders);
    $('#categoryFilter').addEventListener('change', renderOrders);
    $('#statusFilter').addEventListener('change', renderOrders);
    $('#sortAmount').addEventListener('click', () => {
      amountAscending = !amountAscending;
      $('#sortAmount').textContent = amountAscending ? 'AMOUNT ↑' : 'AMOUNT ↓';
      $('#sortAmount').setAttribute('aria-label', `Sort by amount, ${amountAscending ? 'ascending' : 'descending'}`);
      renderOrders();
    });
    $('#clearFilters').addEventListener('click', () => {
      $('#searchInput').value = '';
      $('#categoryFilter').value = '';
      $('#statusFilter').value = '';
      renderOrders();
    });
    $('#exportBtn').addEventListener('click', exportCsv);
  } catch (error) {
    console.error('Dashboard data could not be loaded:', error);
    $('#loadingMessage').hidden = true;
    $('#errorMessage').hidden = false;
  }
}

document.addEventListener('DOMContentLoaded', initDashboard);
