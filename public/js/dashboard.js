document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return window.location.href = '/auth';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.name) {
        document.getElementById('welcome-msg').textContent = `Welcome back, ${user.name}!`;
        document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
    }

    await loadDashboard();
});

const loadDashboard = async () => {
    try {
        const [urlsData, changesData] = await Promise.all([
            api.get('/urls'),
            api.get('/changes')
        ]);

        const urls = urlsData.urls || [];
        const changes = changesData.changes || [];
        const unread = changesData.unreadCount || 0;

        const active = urls.filter(u => u.status === 'active').length;
        const paused = urls.filter(u => u.status === 'paused').length;

        document.getElementById('total-urls').textContent = urls.length;
        document.getElementById('active-urls').textContent = active;
        document.getElementById('paused-urls').textContent = paused;
        document.getElementById('unread-changes').textContent = unread;

        renderUrls(urls.slice(0, 6));
        renderChanges(changes.slice(0, 6));

    } catch (error) {
        showToast('Failed to load dashboard', 'error');
    }
};

const renderUrls = (urls) => {
    const container = document.getElementById('urls-list');
    if (urls.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>&#128279;</p>
                <p>No URLs monitored yet</p>
                <a href="/urls" class="btn btn-primary mt-2">Add your first URL</a>
            </div>`;
        return;
    }

    container.innerHTML = urls.map(url => `
        <div class="url-item">
            <div class="url-info">
                <p class="url-label">${url.label || url.url}</p>
                <p class="url-addr">${url.url}</p>
            </div>
            <div class="url-meta">
                ${url.tag_name ? `<span class="badge" style="background:${url.tag_color}22;color:${url.tag_color}">${url.tag_name}</span>` : ''}
                <span class="badge badge-${url.status}">${url.status}</span>
            </div>
        </div>
    `).join('');
};

const renderChanges = (changes) => {
    const container = document.getElementById('changes-list');
    if (changes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>&#128203;</p>
                <p>No changes detected yet</p>
                <p class="text-muted mt-1">Changes will appear here once detected</p>
            </div>`;
        return;
    }

    container.innerHTML = changes.map(change => `
        <div class="change-item">
            <div class="change-dot ${change.is_read ? '' : 'unread'}"></div>
            <div class="change-info">
                <p class="change-label">${change.label || change.url}</p>
                <p class="change-time">${timeAgo(change.detected_at)}</p>
            </div>
        </div>
    `).join('');
};

const timeAgo = (timestamp) => {
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 60)    return 'Just now';
    if (diff < 3600)  return `${Math.floor(diff / 60)} minutes ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
};

const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth';
};

const showToast = (message, type = 'info') => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
};
```

Save with **Ctrl + S**.

---

Open your browser and go to:
```
