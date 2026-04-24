const applyTheme = (dark) => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('darkMode', dark ? 'true' : 'false');
    const toggles = document.querySelectorAll('.dark-toggle');
    toggles.forEach(t => t.checked = dark);
};

const initDarkMode = () => {
    const saved = localStorage.getItem('darkMode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved !== null ? saved === 'true' : prefersDark);
};

const toggleDarkMode = () => {
    const current = localStorage.getItem('darkMode') === 'true';
    applyTheme(!current);
};

document.addEventListener('DOMContentLoaded', initDarkMode);