document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) return window.location.href = '/auth';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.name) {
        document.getElementById('profile-name').value     = user.name;
        document.getElementById('profile-email').value    = user.email || '';
        document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
    }

    const dark = localStorage.getItem('darkMode') === 'true';
    document.getElementById('dark-mode-toggle').checked = dark;

    await loadSettings();
});

const loadSettings = async () => {
    try {
        const data = await api.get('/settings');
        const s    = data.settings;

        document.getElementById('default-interval').value  = s.default_interval || 60;
        document.getElementById('notif-email').checked     = s.notif_email === 1;
        document.getElementById('notif-telegram').checked  = s.notif_telegram === 1;

        if (s.notif_telegram) {
            document.getElementById('telegram-input').classList.remove('hidden');
            document.getElementById('telegram-chat-id').value = s.telegram_chat_id || '';
        }

    } catch (error) {
        showToast('Failed to load settings', 'error');
    }
};

const handleUpdateProfile = async () => {
    const name = document.getElementById('profile-name').value.trim();

    if (!name) {
        showToast('Name cannot be empty', 'error');
        return;
    }

    try {
        await api.patch('/settings/profile', { name });
        const user  = JSON.parse(localStorage.getItem('user') || '{}');
        user.name   = name;
        localStorage.setItem('user', JSON.stringify(user));
        document.getElementById('user-avatar').textContent = name.charAt(0).toUpperCase();
        showToast('Profile updated successfully!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const handleDarkModeToggle = (checked) => {
    applyTheme(checked);
    handleSaveSettings();
};

const handleSaveSettings = async () => {
    try {
        await api.patch('/settings/update', {
            dark_mode:       document.getElementById('dark-mode-toggle').checked ? 1 : 0,
            default_interval: parseInt(document.getElementById('default-interval').value),
            notif_email:     document.getElementById('notif-email').checked ? 1 : 0,
            notif_telegram:  document.getElementById('notif-telegram').checked ? 1 : 0,
            telegram_chat_id: document.getElementById('telegram-chat-id')?.value || null
        });
        showToast('Settings saved!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
};

const toggleTelegram = (checked) => {
    document.getElementById('telegram-input').classList.toggle('hidden', !checked);
};

const handleDeleteAccount = async () => {
    const confirm1 = confirm('Are you sure you want to delete your account? This cannot be undone.');
    if (!confirm1) return;

    const confirm2 = confirm('All your URLs, history, and data will be permanently deleted. Continue?');
    if (!confirm2) return;

    try {
        await api.delete('/auth/delete');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('darkMode');
        window.location.href = '/auth';
    } catch (error) {
        showToast(error.message, 'error');
    }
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