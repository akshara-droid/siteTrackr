let allUrls = [];
let allTags = [];
let selectedColor = '#378ADD';

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return window.location.href = '/auth';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.name) {
        document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
    }

    await loadData();
});

const loadData = async () => {
    try {
        const [urlsData, tagsData] = await Promise.all([
            api.get('/urls'),
            api.get('/tags')
        ]);
        allUrls = urlsData.urls || [];
        allTags = tagsData.tags || [];
        renderUrls(allUrls);
        populateTagFilters();
    } catch (error) {
        showToast('Failed to load data', 'error');
    }
};

const populateTagFilters = () => {
    const tagFilter = document.getElementById('tag-filter');
    const addTag = document.getElementById('add-tag');

    tagFilter.innerHTML = '<option value="">All Tags</option>';
    addTag.innerHTML = '<option value="">No tag</option>';

    allTags.forEach(tag => {
        tagFilter.innerHTML += `<option value="${tag.id}">${tag.name}</option>`;
        addTag.innerHTML += `<option value="${tag.id}">${tag.name}</option>`;
    });

    addTag.innerHTML += `<option value="__new__">+ Create new tag</option>`;
};

const filterUrls = () => {
    const search = document.getElementById('search-input').value.toLowerCase();
    const tagId = document.getElementById('tag-filter').value;
    const status = document.getElementById('status-filter').value;

    const filtered = allUrls.filter(url => {
        const matchSearch = url.label?.toLowerCase().includes(search) ||
                           url.url.toLowerCase().includes(search);
        const matchTag    = !tagId || String(url.tag_id) === tagId;
        const matchStatus = !status || url.status === status;
        return matchSearch && matchTag && matchStatus;
    });

    renderUrls(filtered);
};

const renderUrls = (urls) => {
    const container = document.getElementById('urls-container');

    if (urls.length === 0) {
        container.innerHTML = `
            <div class="empty-state card">
                <p style="font-size:40px">&#128279;</p>
                <p>No URLs found</p>
                <p class="text-muted">Try adjusting your filters</p>
                <button class="btn btn-primary mt-2" onclick="openAddModal()">+ Add URL</button>
            </div>`;
        return;
    }

    container.innerHTML = urls.map(url => `
        <div class="url-card" id="url-${url.id}">
            <div class="url-card-header">
                <div style="min-width:0">
                    <p class="url-card-title">${url.label || url.url}</p>
                    <p class="url-card-addr">${url.url}</p>
                </div>
            </div>
            <div class="url-card-badges">
                ${url.tag_name ? `
                    <span class="badge" style="background:${url.tag_color}22;color:${url.tag_color}">
                        ${url.tag_name}
                    </span>` : ''}
                <span class="badge badge-${url.status}">${url.status}</span>
            </div>
            <div class="url-card-meta">
                <span>&#9200; Every ${formatInterval(url.check_interval)}</span>
                <span>${url.last_checked ? 'Last checked: ' + timeAgo(url.last_checked) : 'Not checked yet'}</span>
            </div>
            <div style="margin-bottom:12px">
                <select class="interval-select" onchange="handleIntervalChange(${url.id}, this.value)">
                    <option value="15"  ${url.check_interval==15   ? 'selected':''}>Every 15 min</option>
                    <option value="30"  ${url.check_interval==30   ? 'selected':''}>Every 30 min</option>
                    <option value="60"  ${url.check_interval==60   ? 'selected':''}>Every 1 hour</option>
                    <option value="360" ${url.check_interval==360  ? 'selected':''}>Every 6 hours</option>
                    <option value="720" ${url.check_interval==720  ? 'selected':''}>Every 12 hours</option>
                    <option value="1440"${url.check_interval==1440 ? 'selected':''}>Every day</option>
                </select>
            </div>
            <div class="url-card-actions">
                <button class="btn-${url.status === 'active' ? 'pause' : 'resume'}"
                    onclick="handleTogglePause(${url.id})">
                    ${url.status === 'active' ? '⏸ Pause' : '▶ Resume'}
                </button>
                <button class="btn-delete" onclick="handleDelete(${url.id})">
                    &#128465; Delete
                </button>
            </div>
        </div>
    `).join('');
};

const openAddModal = () => {
    document.getElementById('add-modal').classList.remove('hidden');
};

const closeAddModal = () => {
    document.getElementById('add-modal').classList.add('hidden');
    document.getElementById('add-url').value = '';
    document.getElementById('add-label').value = '';
    document.getElementById('add-error').classList.add('hidden');
};

const openTagModal = () => {
    document.getElementById('tag-modal').classList.remove('hidden');
};

const closeTagModal = () => {
    document.getElementById('tag-modal').classList.add('hidden');
    document.getElementById('new-tag-name').value = '';
};

document.addEventListener('change', (e) => {
    if (e.target.id === 'add-tag' && e.target.value === '__new__') {
        openTagModal();
        e.target.value = '';
    }
});

document.querySelectorAll('.color-opt').forEach(opt => {
    opt.addEventListener('click', () => {
        document.querySelectorAll('.color-opt').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        selectedColor = opt.dataset.color;
    });
});

const handleAddUrl = async () => {
    const url      = document.getElementById('add-url').value.trim();
    const label    = document.getElementById('add-label').value.trim();
    const tagId    = document.getElementById('add-tag').value;
    const interval = document.getElementById('add-interval').value;

    if (!url) {
        document.getElementById('add-error').textContent = 'URL is required';
        document.getElementById('add-error').classList.remove('hidden');
        return;
    }

    try {
        await api.post('/urls/add', {
            url,
            label,
            tagId: tagId || null,
            checkInterval: parseInt(interval)
        });
        closeAddModal();
        showToast('URL added successfully!', 'success');
        await loadData();
    } catch (error) {
        document.getElementById('add-error').textContent = error.message;
        document.getElementById('add-error').classList.remove('hidden');
    }
};

const handleCreateTag = async () => {
    const name = document.getElementById('new-tag-name').value.trim();

    if (!name) {
        document.getElementById('tag-error').textContent = 'Tag name is required';
        document.getElementById('tag-error').classList.remove('hidden');
        return;
    }

    try {
        await api.post('/tags/create', { name, color: selectedColor });
        closeTagModal();
        showToast('Tag created!', 'success');
        await loadData();
    } catch (error) {
        document.getElementById('tag-error').textContent = error.message;
        document.getElementById('tag-error').classList.remove('hidden');
    }
};

const handleTogglePause = async (id) => {
    try {
        const data = await api.patch(`/urls/${id}/pause`);
        showToast(data.message, 'success');
        await loadData();
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const handleIntervalChange = async (id, interval) => {
    try {
        await api.patch(`/urls/${id}/interval`, { interval: parseInt(interval) });
        showToast('Interval updated!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this URL?')) return;
    try {
        await api.delete(`/urls/${id}`);
        showToast('URL deleted', 'success');
        await loadData();
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const formatInterval = (mins) => {
    if (mins < 60)   return `${mins} min`;
    if (mins < 1440) return `${mins / 60} hr`;
    return `${mins / 1440} day`;
};

const timeAgo = (timestamp) => {
    const now  = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 60)    return 'Just now';
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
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