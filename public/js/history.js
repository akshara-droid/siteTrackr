let allChanges = [];
let allTags    = [];

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return window.location.href = '/auth';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.name) {
        document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
    }

    await loadHistory();
});

const loadHistory = async () => {
    try {
        const [changesData, tagsData] = await Promise.all([
            api.get('/changes'),
            api.get('/tags')
        ]);

        allChanges = changesData.changes || [];
        allTags    = tagsData.tags || [];

        populateTagFilter();
        updateStats(allChanges);
        renderHistory(allChanges);

    } catch (error) {
        showToast('Failed to load history', 'error');
    }
};

const populateTagFilter = () => {
    const filter = document.getElementById('tag-filter');
    filter.innerHTML = '<option value="">All Tags</option>';
    allTags.forEach(tag => {
        filter.innerHTML += `<option value="${tag.id}">${tag.name}</option>`;
    });
};

const updateStats = (changes) => {
    const unread      = changes.filter(c => !c.is_read).length;
    const urlsAffected = [...new Set(changes.map(c => c.url_id))].length;

    document.getElementById('total-changes').textContent  = changes.length;
    document.getElementById('unread-count').textContent   = unread;
    document.getElementById('urls-affected').textContent  = urlsAffected;
};

const filterHistory = () => {
    const search   = document.getElementById('search-input').value.toLowerCase();
    const tagId    = document.getElementById('tag-filter').value;
    const dateFrom = document.getElementById('date-from').value;
    const dateTo   = document.getElementById('date-to').value;

    const filtered = allChanges.filter(change => {
        const matchSearch = change.label?.toLowerCase().includes(search) ||
                            change.url.toLowerCase().includes(search);
        const matchTag    = !tagId || String(change.tag_id) === tagId;

        const ts = change.detected_at * 1000;
        const matchFrom = !dateFrom || ts >= new Date(dateFrom).getTime();
        const matchTo   = !dateTo   || ts <= new Date(dateTo).getTime() + 86400000;

        return matchSearch && matchTag && matchFrom && matchTo;
    });

    updateStats(filtered);
    renderHistory(filtered);
};

const clearFilters = () => {
    document.getElementById('search-input').value = '';
    document.getElementById('tag-filter').value   = '';
    document.getElementById('date-from').value    = '';
    document.getElementById('date-to').value      = '';
    updateStats(allChanges);
    renderHistory(allChanges);
};

const renderHistory = (changes) => {
    const tbody = document.getElementById('history-body');

    if (changes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="table-empty">
                    No history found — try adjusting your filters
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = changes.map(change => `
        <tr>
            <td>
                <div class="url-cell-label">${change.label || change.url}</div>
                <div class="url-cell-addr">${change.url}</div>
            </td>
            <td>
                ${change.tag_name ? `
                    <span class="badge" style="background:${change.tag_color}22;color:${change.tag_color}">
                        ${change.tag_name}
                    </span>` : '<span class="text-muted">—</span>'}
            </td>
            <td>${formatDate(change.detected_at)}</td>
            <td>
                <span class="badge ${change.is_read ? 'badge-paused' : 'badge-active'}">
                    ${change.is_read ? 'Read' : 'Unread'}
                </span>
            </td>
            <td>
                <button class="compare-btn" onclick='openCompareModal(${JSON.stringify(change).replace(/'/g, "&#39;")})'>
                    &#128247; Compare
                </button>
            </td>
        </tr>
    `).join('');
};

const openCompareModal = (change) => {
    document.getElementById('compare-title').textContent = change.label || change.url;
    document.getElementById('compare-sub').textContent   = formatDate(change.detected_at);
    document.getElementById('compare-modal').classList.remove('hidden');

    const beforeImg  = document.getElementById('compare-before');
    const afterImg   = document.getElementById('compare-after');
    const beforeNoSS = document.getElementById('before-no-ss');
    const afterNoSS  = document.getElementById('after-no-ss');

    beforeImg.style.display  = 'block';
    afterImg.style.display   = 'block';
    beforeNoSS.style.display = 'none';
    afterNoSS.style.display  = 'none';

    const oldSrc = change.old_screenshot_url || null;
    const newSrc = change.new_screenshot_url || null;

    console.log('[HistoryCompare] Old screenshot URL:', oldSrc);
    console.log('[HistoryCompare] New screenshot URL:', newSrc);

    if (oldSrc) {
        beforeImg.src     = oldSrc;
        beforeImg.onerror = () => {
            console.error('[HistoryCompare] Failed to load before image:', oldSrc);
            beforeImg.style.display  = 'none';
            beforeNoSS.style.display = 'flex';
        };
    } else {
        beforeImg.style.display  = 'none';
        beforeNoSS.style.display = 'flex';
    }

    if (newSrc) {
        afterImg.src     = newSrc;
        afterImg.onerror = () => {
            console.error('[HistoryCompare] Failed to load after image:', newSrc);
            afterImg.style.display  = 'none';
            afterNoSS.style.display = 'flex';
        };
    } else {
        afterImg.style.display  = 'none';
        afterNoSS.style.display = 'flex';
    }

    try {
        const diff = JSON.parse(change.diff_text || '{}');
        document.getElementById('removed-lines').innerHTML =
            (diff.removed || []).length > 0
            ? diff.removed.map(l => `<span class="line-removed">&#8722; ${l}</span>`).join('')
            : '<span style="padding:8px;display:block;color:var(--text-muted);font-size:12px">No removed lines detected</span>';

        document.getElementById('added-lines').innerHTML =
            (diff.added || []).length > 0
            ? diff.added.map(l => `<span class="line-added">&#43; ${l}</span>`).join('')
            : '<span style="padding:8px;display:block;color:var(--text-muted);font-size:12px">No added lines detected</span>';
    } catch {
        document.getElementById('removed-lines').innerHTML = '<span style="padding:8px;display:block;color:var(--text-muted)">No diff data</span>';
        document.getElementById('added-lines').innerHTML   = '<span style="padding:8px;display:block;color:var(--text-muted)">No diff data</span>';
    }
};

const closeCompareModal = () => {
    document.getElementById('compare-modal').classList.add('hidden');
};

const exportCSV = () => {
    if (allChanges.length === 0) {
        showToast('No data to export', 'error');
        return;
    }

    const headers = ['Label', 'URL', 'Tag', 'Detected At', 'Status'];
    const rows = allChanges.map(c => [
        c.label || c.url,
        c.url,
        c.tag_name || '',
        formatDate(c.detected_at),
        c.is_read ? 'Read' : 'Unread'
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `sitetrackr-history-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV exported!', 'success');
};

const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth';
};

const showToast = (message, type = 'info') => {
    const container = document.getElementById('toast-container');
    const toast     = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
};