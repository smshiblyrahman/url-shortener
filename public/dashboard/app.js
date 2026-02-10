// State
const API_BASE = '/api';
let token = localStorage.getItem('token');
let currentUser = null;
let currentPage = 1;
let totalPages = 1;
let currentAnalyticsCode = '';
let clicksChart = null;
let countriesChart = null;
let devicesChart = null;
let modalClicksChart = null;

// Init
document.addEventListener('DOMContentLoaded', () => {
    if (token) {
        loadDashboard();
    }
});

// API Helper
async function api(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'API Error');
    }
    return data.data || data;
}

// Auth
function toggleAuth() {
    document.getElementById('login-form').classList.toggle('hidden');
    document.getElementById('register-form').classList.toggle('hidden');
}

async function handleLogin(e) {
    e.preventDefault();
    try {
        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: document.getElementById('login-email').value,
                password: document.getElementById('login-password').value,
            }),
        });
        token = data.accessToken;
        localStorage.setItem('token', token);
        currentUser = data.user;
        showToast('Login successful!', 'success');
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    try {
        const data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                name: document.getElementById('reg-name').value,
                email: document.getElementById('reg-email').value,
                password: document.getElementById('reg-password').value,
            }),
        });
        token = data.accessToken;
        localStorage.setItem('token', token);
        currentUser = data.user;
        showToast('Account created!', 'success');
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function logout() {
    token = null;
    localStorage.removeItem('token');
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
}

// Dashboard
async function loadDashboard() {
    try {
        if (!currentUser) {
            currentUser = await api('/auth/me');
        }
        document.getElementById('user-name').textContent = currentUser.name || currentUser.email;
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('dashboard-section').classList.remove('hidden');

        await Promise.all([loadStats(), loadUrls(1)]);
    } catch (err) {
        logout();
        showToast('Session expired. Please login again.', 'error');
    }
}

async function loadStats() {
    try {
        const stats = await api('/analytics/dashboard');
        document.getElementById('stat-total-clicks').textContent = formatNumber(stats.totalClicks);
        document.getElementById('stat-today-clicks').textContent = formatNumber(stats.clicksToday);
        document.getElementById('stat-week-clicks').textContent = formatNumber(stats.clicksThisWeek);

        renderClicksChart(stats.clicksTrend);
        renderCountriesChart(stats.topCountries);
        renderDevicesChart(stats.deviceBreakdown);
        renderTopUrls(stats.topUrls);
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

// URLs
async function handleCreateUrl(e) {
    e.preventDefault();
    try {
        const body = {
            originalUrl: document.getElementById('original-url').value,
        };
        const alias = document.getElementById('custom-alias').value.trim();
        const title = document.getElementById('url-title').value.trim();
        if (alias) body.customAlias = alias;
        if (title) body.title = title;

        const data = await api('/urls', { method: 'POST', body: JSON.stringify(body) });

        document.getElementById('created-url').classList.remove('hidden');
        const link = document.getElementById('short-url-link');
        link.href = data.shortUrl;
        link.textContent = data.shortUrl;

        document.getElementById('original-url').value = '';
        document.getElementById('custom-alias').value = '';
        document.getElementById('url-title').value = '';

        showToast('URL shortened!', 'success');
        loadUrls(1);
        loadStats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function copyShortUrl() {
    const url = document.getElementById('short-url-link').textContent;
    navigator.clipboard.writeText(url);
    showToast('Copied to clipboard!', 'success');
}

async function loadUrls(page) {
    try {
        const data = await api(`/urls?page=${page}&limit=10`);
        currentPage = data.page;
        totalPages = data.totalPages;

        document.getElementById('stat-active-links').textContent = data.total;
        document.getElementById('page-info').textContent = `Page ${currentPage} of ${totalPages}`;
        document.getElementById('prev-btn').disabled = currentPage <= 1;
        document.getElementById('next-btn').disabled = currentPage >= totalPages;

        const tbody = document.getElementById('urls-table-body');
        tbody.innerHTML = data.urls.map(url => `
            <tr class="border-b border-gray-100 hover:bg-gray-50">
                <td class="py-3 px-4">
                    <a href="${url.shortUrl}" target="_blank" class="text-indigo-600 hover:underline font-medium">${url.shortCode}</a>
                </td>
                <td class="py-3 px-4">
                    <span class="text-gray-600 text-sm truncate block max-w-[300px]" title="${url.originalUrl}">${url.originalUrl}</span>
                </td>
                <td class="py-3 px-4">
                    <span class="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-sm font-medium">${url.clickCount}</span>
                </td>
                <td class="py-3 px-4 text-sm text-gray-500">${new Date(url.createdAt).toLocaleDateString()}</td>
                <td class="py-3 px-4">
                    <div class="flex gap-2">
                        <button onclick="openAnalyticsModal('${url.shortCode}')" class="text-indigo-600 hover:text-indigo-800 text-sm font-medium">📊 Stats</button>
                        <button onclick="deleteUrl('${url.shortCode}')" class="text-red-500 hover:text-red-700 text-sm font-medium">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Failed to load URLs:', err);
    }
}

async function deleteUrl(shortCode) {
    if (!confirm('Delete this URL?')) return;
    try {
        await fetch(`${API_BASE}/urls/${shortCode}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        showToast('URL deleted', 'success');
        loadUrls(currentPage);
        loadStats();
    } catch (err) {
        showToast('Failed to delete URL', 'error');
    }
}

// Analytics Modal
async function openAnalyticsModal(shortCode) {
    currentAnalyticsCode = shortCode;
    document.getElementById('analytics-modal').classList.remove('hidden');
    document.getElementById('modal-title').textContent = `Analytics: /${shortCode}`;
    await loadUrlAnalytics(shortCode, '7d');
}

function closeAnalyticsModal() {
    document.getElementById('analytics-modal').classList.add('hidden');
    if (modalClicksChart) { modalClicksChart.destroy(); modalClicksChart = null; }
}

async function loadUrlAnalytics(shortCode, period) {
    try {
        document.querySelectorAll('.period-btn').forEach(btn => {
            btn.className = btn.dataset.period === period ? 'btn-primary text-sm period-btn' : 'btn-secondary text-sm period-btn';
        });

        const data = await api(`/analytics/${shortCode}?period=${period}`);

        document.getElementById('modal-total-clicks').textContent = formatNumber(data.totalClicks);
        document.getElementById('modal-top-country').textContent = data.clicksByCountry[0]?.country || '-';
        document.getElementById('modal-top-device').textContent = data.clicksByDevice[0]?.deviceType || '-';

        if (modalClicksChart) modalClicksChart.destroy();
        const ctx = document.getElementById('modal-clicks-chart').getContext('2d');
        modalClicksChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.clicksByDate.map(d => new Date(d.date).toLocaleDateString()),
                datasets: [{
                    label: 'Clicks',
                    data: data.clicksByDate.map(d => parseInt(d.clicks)),
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.4,
                }],
            },
            options: { responsive: true, plugins: { legend: { display: false } } },
        });

        const referrersDiv = document.getElementById('modal-referrers');
        referrersDiv.innerHTML = data.clicksByReferrer.length ? data.clicksByReferrer.map(r => `
            <div class="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span class="text-sm text-gray-600 truncate max-w-[250px]">${r.referrer || 'Direct'}</span>
                <span class="text-sm font-medium text-indigo-600">${r.clicks}</span>
            </div>
        `).join('') : '<p class="text-gray-400 text-sm">No referrer data yet</p>';

        const recentBody = document.getElementById('modal-recent-clicks');
        recentBody.innerHTML = data.recentClicks.map(c => `
            <tr class="border-b border-gray-50">
                <td class="py-2 px-3 text-gray-500">${new Date(c.clickedAt).toLocaleString()}</td>
                <td class="py-2 px-3">${c.country}</td>
                <td class="py-2 px-3">${c.deviceType}</td>
                <td class="py-2 px-3">${c.browser}</td>
                <td class="py-2 px-3 truncate max-w-[150px]">${c.referrer || 'Direct'}</td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load analytics', 'error');
    }
}

// Charts
function renderClicksChart(data) {
    if (clicksChart) clicksChart.destroy();
    const ctx = document.getElementById('clicks-chart').getContext('2d');
    clicksChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(d => new Date(d.date).toLocaleDateString()),
            datasets: [{
                label: 'Clicks',
                data: data.map(d => parseInt(d.clicks)),
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#6366f1',
            }],
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
        },
    });
}

function renderCountriesChart(data) {
    if (countriesChart) countriesChart.destroy();
    const ctx = document.getElementById('countries-chart').getContext('2d');
    const colors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe', '#818cf8', '#4f46e5', '#4338ca', '#3730a3'];
    countriesChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(d => d.country),
            datasets: [{
                data: data.map(d => parseInt(d.clicks)),
                backgroundColor: colors.slice(0, data.length),
            }],
        },
        options: { responsive: true, plugins: { legend: { position: 'right' } } },
    });
}

function renderDevicesChart(data) {
    if (devicesChart) devicesChart.destroy();
    const ctx = document.getElementById('devices-chart').getContext('2d');
    const colors = { desktop: '#6366f1', mobile: '#8b5cf6', tablet: '#a78bfa' };
    devicesChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: data.map(d => d.deviceType || 'Unknown'),
            datasets: [{
                data: data.map(d => parseInt(d.clicks)),
                backgroundColor: data.map(d => colors[d.deviceType] || '#ddd6fe'),
            }],
        },
        options: { responsive: true, plugins: { legend: { position: 'right' } } },
    });
}

function renderTopUrls(data) {
    const container = document.getElementById('top-urls-list');
    container.innerHTML = data.length ? data.map((url, i) => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center gap-3">
                <span class="text-lg font-bold text-gray-300">#${i + 1}</span>
                <div>
                    <a href="/${url.shortCode}" target="_blank" class="text-indigo-600 font-medium hover:underline">/${url.shortCode}</a>
                    <p class="text-xs text-gray-400 truncate max-w-[250px]">${url.title || url.originalUrl}</p>
                </div>
            </div>
            <span class="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-bold">${formatNumber(parseInt(url.clicks))}</span>
        </div>
    `).join('') : '<p class="text-gray-400 text-sm text-center py-4">No data yet. Create some URLs!</p>';
}

// Utilities
function formatNumber(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n?.toString() || '0';
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const colors = { success: 'bg-green-500', error: 'bg-red-500', info: 'bg-blue-500' };
    const toast = document.createElement('div');
    toast.className = `${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg mb-2 fade-in`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
}
