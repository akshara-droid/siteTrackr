let currentChange = null;

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return window.location.href = '/auth';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.name) {
        document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
    }

    await loadChanges();
});

const loadChanges = async () => {
    try {
        const data = await api.get('/changes');
        renderChanges(data.changes || []);
    } catch (error) {
        showToast('Failed to load changes', 'error');
    }
};
const generatePixelDiff = async (beforeSrc, afterSrc) => {
    return new Promise((resolve) => {
        const canvas  = document.createElement('canvas');
        const ctx     = canvas.getContext('2d');
        const imgBefore = new Image();
        const imgAfter  = new Image();
        let loaded = 0;

        const tryGenerate = () => {
            loaded++;
            if (loaded < 2) return;

            const w = Math.min(imgBefore.naturalWidth,  imgAfter.naturalWidth);
            const h = Math.min(imgBefore.naturalHeight, imgAfter.naturalHeight);

            if (w === 0 || h === 0) {
                resolve(null);
                return;
            }

            canvas.width  = w;
            canvas.height = h;

            ctx.drawImage(imgAfter, 0, 0, w, h);
            const afterData  = ctx.getImageData(0, 0, w, h);

            ctx.drawImage(imgBefore, 0, 0, w, h);
            const beforeData = ctx.getImageData(0, 0, w, h);

            const diffData   = ctx.createImageData(w, h);
            let diffCount    = 0;
            const threshold  = 30;

            for (let i = 0; i < beforeData.data.length; i += 4) {
                const rDiff = Math.abs(beforeData.data[i]     - afterData.data[i]);
                const gDiff = Math.abs(beforeData.data[i + 1] - afterData.data[i + 1]);
                const bDiff = Math.abs(beforeData.data[i + 2] - afterData.data[i + 2]);
                const diff  = (rDiff + gDiff + bDiff) / 3;

                if (diff > threshold) {
                    diffData.data[i]     = afterData.data[i];
                    diffData.data[i + 1] = afterData.data[i + 1];
                    diffData.data[i + 2] = afterData.data[i + 2];
                    diffData.data[i + 3] = 255;
                    diffCount++;
                } else {
                    diffData.data[i]     = afterData.data[i];
                    diffData.data[i + 1] = afterData.data[i + 1];
                    diffData.data[i + 2] = afterData.data[i + 2];
                    diffData.data[i + 3] = 60;
                }
            }

            ctx.putImageData(diffData, 0, 0);

            ctx.putImageData(diffData, 0, 0);
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width  = w;
            tempCanvas.height = h;
            const tCtx = tempCanvas.getContext('2d');

            tCtx.drawImage(imgAfter, 0, 0, w, h);

            for (let i = 0; i < beforeData.data.length; i += 4) {
                const rDiff = Math.abs(beforeData.data[i]     - afterData.data[i]);
                const gDiff = Math.abs(beforeData.data[i + 1] - afterData.data[i + 1]);
                const bDiff = Math.abs(beforeData.data[i + 2] - afterData.data[i + 2]);
                const diff  = (rDiff + gDiff + bDiff) / 3;

                if (diff > threshold) {
                    const x = (i / 4) % w;
                    const y = Math.floor((i / 4) / w);
                    tCtx.fillStyle = 'rgba(255, 50, 50, 0.55)';
                    tCtx.fillRect(x, y, 1, 1);
                }
            }

            const diffPercent = ((diffCount / (w * h)) * 100).toFixed(2);
            resolve({
                dataUrl: tempCanvas.toDataURL('image/png'),
                diffPercent
            });
        };

        imgBefore.crossOrigin = 'anonymous';
        imgAfter.crossOrigin  = 'anonymous';
        imgBefore.onload  = tryGenerate;
        imgAfter.onload   = tryGenerate;
        imgBefore.onerror = () => resolve(null);
        imgAfter.onerror  = () => resolve(null);
        imgBefore.src = beforeSrc;
        imgAfter.src  = afterSrc;
    });
};
const renderChanges = (changes) => {
    const container = document.getElementById('changes-container');

    if (changes.length === 0) {
        container.innerHTML = `
            <div class="card" style="text-align:center;padding:3rem">
                <p style="font-size:40px">&#128203;</p>
                <p style="font-size:16px;font-weight:500;margin-top:1rem">No changes detected yet</p>
                <p class="text-muted mt-1">Add URLs to monitor and changes will appear here</p>
                <a href="/urls" class="btn btn-primary mt-2">Add URLs</a>
            </div>`;
        return;
    }

    container.innerHTML = changes.map(change => `
        <div class="change-card ${change.is_read ? '' : 'unread'}" id="change-${change.id}">
            <div class="change-card-header">
                <div>
                    <p class="change-card-title">${change.label || change.url}</p>
                    <p class="change-card-url">${change.url}</p>
                </div>
                ${!change.is_read ? '<span class="badge badge-active">New</span>' : ''}
            </div>
            <div class="change-card-meta">
                ${change.tag_name ? `
                    <span class="badge" style="background:${change.tag_color}22;color:${change.tag_color}">
                        ${change.tag_name}
                    </span>` : ''}
                <span class="change-time">&#128337; ${timeAgo(change.detected_at)}</span>
            </div>
            <div class="change-card-actions">
                <button class="btn-diff" onclick="openDiffModal(${JSON.stringify(change).replace(/"/g, '&quot;')})">
                    &#128247; View Screenshot Diff
                </button>
                ${!change.is_read ? `
                    <button class="btn-read" onclick="handleMarkRead(${change.id})">
                        &#10003; Mark as read
                    </button>` : ''}
            </div>
        </div>
    `).join('');
};

const openDiffModal = async (change) => {
    currentChange = change;
    document.getElementById('diff-modal-title').textContent = change.label || change.url;
    document.getElementById('diff-modal-sub').textContent   = timeAgo(change.detected_at);
    document.getElementById('diff-modal').classList.remove('hidden');

    const oldSrc = change.old_screenshot_url || null;
    const newSrc = change.new_screenshot_url || null;

    console.log('[DiffModal] Old screenshot URL:', oldSrc);
    console.log('[DiffModal] New screenshot URL:', newSrc);

    const sliderView = document.getElementById('slider-view');

    if (oldSrc && newSrc) {
        document.getElementById('before-img').src = oldSrc;
        document.getElementById('after-img').src  = newSrc;
        document.getElementById('sbs-before').src = oldSrc;
        document.getElementById('sbs-after').src  = newSrc;
        initSlider();

        const pixelTab = document.getElementById('pixel-diff-tab');
        if (pixelTab) pixelTab.style.display = 'inline-block';

        const pixelView  = document.getElementById('pixel-view');
        const pixelImg   = document.getElementById('pixel-diff-img');
        const pixelStats = document.getElementById('pixel-diff-stats');

        if (pixelView && pixelImg) {
            pixelImg.src = '';
            pixelStats.textContent = 'Generating pixel diff...';
            pixelView.classList.remove('hidden');
            pixelView.classList.add('hidden');

            const result = await generatePixelDiff(oldSrc, newSrc);
            if (result) {
                pixelImg.src = result.dataUrl;
                pixelStats.innerHTML = `
                    <span class="diff-stat-badge">
                        ${result.diffPercent}% pixels changed
                    </span>
                    <span class="diff-stat-hint">Red areas show where changes occurred</span>
                `;
            } else {
                pixelStats.textContent = 'Could not generate pixel diff';
            }
        }

    } else {
        sliderView.innerHTML = `
            <div class="no-screenshots">
                <p style="font-size:36px">&#128247;</p>
                <p style="font-weight:500;margin-top:8px">Screenshots not available</p>
                <p style="font-size:13px;color:var(--text-muted);margin-top:4px">
                    Screenshots are captured on the next scheduled check
                </p>
            </div>`;
        const pixelTab = document.getElementById('pixel-diff-tab');
        if (pixelTab) pixelTab.style.display = 'none';
    }

    renderTextDiff(change.diff_text);
};

const closeDiffModal = () => {
    document.getElementById('diff-modal').classList.add('hidden');
    currentChange = null;
};

const switchDiffView = (view) => {
    document.querySelectorAll('.diff-view').forEach(v => v.classList.add('hidden'));
    document.querySelectorAll('.diff-tab').forEach(t => t.classList.remove('active'));

    const targetView = document.getElementById(`${view}-view`);
    if (targetView) targetView.classList.remove('hidden');

    const tabs = document.querySelectorAll('.diff-tab');
    tabs.forEach(t => {
        if (t.getAttribute('onclick')?.includes(view)) {
            t.classList.add('active');
        }
    });
};

const initSlider = () => {
    const container = document.getElementById('slider-container');
    const overlay   = document.getElementById('slider-overlay');
    const handle    = document.getElementById('slider-handle');

    let isDragging = false;

    const setPosition = (x) => {
        const rect = container.getBoundingClientRect();
        let pct = ((x - rect.left) / rect.width) * 100;
        pct = Math.min(Math.max(pct, 2), 98);
        overlay.style.width = pct + '%';
        handle.style.left   = pct + '%';
    };

    container.addEventListener('mousedown',  () => isDragging = true);
    document.addEventListener('mouseup',     () => isDragging = false);
    document.addEventListener('mousemove',   (e) => { if (isDragging) setPosition(e.clientX); });
    container.addEventListener('touchstart', () => isDragging = true);
    document.addEventListener('touchend',    () => isDragging = false);
    document.addEventListener('touchmove',   (e) => { if (isDragging) setPosition(e.touches[0].clientX); });
};

const renderTextDiff = (diffText) => {
    const container = document.getElementById('text-diff-content');
    if (!diffText) {
        container.innerHTML = '<p class="text-muted">No text diff available</p>';
        return;
    }

    try {
        const diff = JSON.parse(diffText);
        let html = '';
        if (diff.added?.length)   html += diff.added.map(l   => `<span class="diff-added">+ ${l}</span>`).join('');
        if (diff.removed?.length) html += diff.removed.map(l => `<span class="diff-removed">- ${l}</span>`).join('');
        if (!html) html = '<p class="text-muted">No significant text changes detected</p>';
        container.innerHTML = html;
    } catch {
        container.innerHTML = '<p class="text-muted">Could not parse diff</p>';
    }
};

const handleMarkRead = async (id) => {
    try {
        await api.patch(`/changes/${id}/read`);
        showToast('Marked as read', 'success');
        await loadChanges();
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const markAllRead = async () => {
    try {
        const data = await api.get('/changes');
        const unread = (data.changes || []).filter(c => !c.is_read);
        await Promise.all(unread.map(c => api.patch(`/changes/${c.id}/read`)));
        showToast('All marked as read', 'success');
        await loadChanges();
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const timeAgo = (timestamp) => {
    const now  = Math.floor(Date.now() / 1000);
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