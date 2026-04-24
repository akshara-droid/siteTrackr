document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        window.location.href = '/dashboard';
    }
});
const togglePassword = (inputId, btn) => {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '&#128064;';
        btn.style.color = 'var(--accent)';
    } else {
        input.type = 'password';
        btn.innerHTML = '&#128065;';
        btn.style.color = '';
    }
};
const showTab = (tab) => {
    document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));

    document.getElementById(`${tab}-form`).classList.remove('hidden');

    if (tab === 'login' || tab === 'signup') {
        document.querySelectorAll('.auth-tab').forEach(t => {
            if (t.textContent.toLowerCase().includes(tab)) {
                t.classList.add('active');
            }
        });
    }

    clearAllErrors();
};

const clearAllErrors = () => {
    document.querySelectorAll('.form-error').forEach(el => {
        el.classList.add('hidden');
        el.textContent = '';
    });
};

const showError = (id, message) => {
    const el = document.getElementById(id);
    el.textContent = message;
    el.classList.remove('hidden');
};

const clearError = (id) => {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = '';
        el.classList.add('hidden');
    }
};

const showSuccess = (id, message) => {
    const el = document.getElementById(id);
    el.textContent = message;
    el.style.background = 'var(--success-light)';
    el.style.color = 'var(--success)';
    el.style.borderLeft = '3px solid var(--success)';
    el.classList.remove('hidden');
};
const copyToken = () => {
    const token = document.getElementById('reset-token-display').textContent;
    navigator.clipboard.writeText(token).then(() => {
        const btn = document.querySelector('.copy-btn');
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy Token', 2000);
    });
};
// ── Login ───────────────────────────────────────────────
const handleLogin = async () => {
    clearError('login-error');

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        return showError('login-error', 'Please fill in all fields');
    }

    const btn = document.querySelector('#login-form .btn-primary');
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
        const data = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        window.location.href = '/dashboard';
    } catch (error) {
        showError('login-error', error.message);
        btn.textContent = 'Sign In';
        btn.disabled = false;
    }
};

// ── Signup ──────────────────────────────────────────────
const handleSignup = async () => {
    clearError('signup-error');

    const name     = document.getElementById('signup-name').value.trim();
    const email    = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm  = document.getElementById('signup-confirm').value;

    if (!name || !email || !password || !confirm) {
        return showError('signup-error', 'Please fill in all fields');
    }

    if (password !== confirm) {
        return showError('signup-error', 'Passwords do not match');
    }

    if (password.length < 6) {
        return showError('signup-error', 'Password must be at least 6 characters');
    }

    const btn = document.querySelector('#signup-form .btn-primary');
    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
        const data = await api.post('/auth/register', { name, email, password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        window.location.href = '/dashboard';
    } catch (error) {
        showError('signup-error', error.message);
        btn.textContent = 'Create Account';
        btn.disabled = false;
    }
};

// ── Forgot Password ─────────────────────────────────────
// ── Forgot Password Flow ────────────────────────────────
let forgotEmail       = '';
let selectedMethod    = '';
let generatedOTP      = '';
let timerInterval     = null;

const goToStep = (step) => {
    document.querySelectorAll('[id^="forgot-step"]').forEach(el => {
        el.classList.add('hidden');
    });
    const target = document.getElementById(`forgot-step-${step}`);
    if (target) {
        target.classList.remove('hidden');
        target.style.animation = 'stepFadeIn 0.25s ease';
    }
};

const handleForgotStep1 = async () => {
    const email = document.getElementById('forgot-email').value.trim();
    const errEl = document.getElementById('step1-error');
    errEl.classList.add('hidden');

    if (!email) {
        errEl.textContent = 'Please enter your email address';
        errEl.classList.remove('hidden');
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = 'Please enter a valid email address';
        errEl.classList.remove('hidden');
        return;
    }

    const btn = document.querySelector('#forgot-step-1 .btn-primary');
    btn.textContent = 'Checking...';
    btn.disabled = true;

    try {
        await api.post('/auth/forgot-password', { email });
        forgotEmail = email;
        document.getElementById('recovery-email-display').textContent =
            `Recovering account for ${email}`;
        goToStep(2);
    } catch (error) {
        errEl.textContent = error.message;
        errEl.classList.remove('hidden');
    } finally {
        btn.textContent = 'Continue';
        btn.disabled = false;
    }
};

const selectRecovery = (method) => {
    selectedMethod = method;

    if (method === 'otp-email' || method === 'otp-whatsapp') {
        generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();

        const msg = method === 'otp-email'
            ? `We sent a 6-digit code to ${forgotEmail}`
            : `We sent a 6-digit code to your WhatsApp`;
        document.getElementById('otp-sent-msg').textContent = msg;

        const otpDemoBox = document.getElementById('otp-demo-box');
        const otpDemoCode = document.getElementById('otp-demo-code');
        otpDemoBox.classList.remove('hidden');
        otpDemoCode.textContent = generatedOTP;

        document.querySelectorAll('.otp-box').forEach(box => box.value = '');
        goToStep('3-otp');
        startOTPTimer();

    } else if (method === 'reset-link') {
        goToStep('3-link');
    } else if (method === 'support') {
        goToStep('3-support');
    }
};

const startOTPTimer = () => {
    clearInterval(timerInterval);
    let seconds = 30;
    document.getElementById('timer-count').textContent = seconds;
    document.getElementById('otp-timer').classList.remove('hidden');
    document.getElementById('resend-btn').classList.add('hidden');

    timerInterval = setInterval(() => {
        seconds--;
        document.getElementById('timer-count').textContent = seconds;
        if (seconds <= 0) {
            clearInterval(timerInterval);
            document.getElementById('otp-timer').classList.add('hidden');
            document.getElementById('resend-btn').classList.remove('hidden');
        }
    }, 1000);
};

const handleResend = () => {
    generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`[DEV] New OTP: ${generatedOTP}`);
    document.querySelectorAll('.otp-box').forEach(box => box.value = '');
    startOTPTimer();
    const errEl = document.getElementById('otp-error');
    errEl.classList.add('hidden');
};

const otpMove = (input, index) => {
    input.classList.toggle('filled', input.value !== '');
    const boxes = document.querySelectorAll('.otp-box');
    if (input.value && index < 5) {
        boxes[index + 1].focus();
    }
    boxes.forEach(box => box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && index > 0) {
            boxes[index - 1].focus();
        }
    }));
};

const handleVerifyOTP = () => {
    const boxes    = document.querySelectorAll('.otp-box');
    const entered  = Array.from(boxes).map(b => b.value).join('');
    const errEl    = document.getElementById('otp-error');
    errEl.classList.add('hidden');

    if (entered.length < 6) {
        errEl.textContent = 'Please enter the complete 6-digit code';
        errEl.classList.remove('hidden');
        return;
    }

    if (entered === generatedOTP) {
        clearInterval(timerInterval);
        goToStep(4);
    } else {
        errEl.textContent = 'Incorrect OTP. Please try again.';
        errEl.classList.remove('hidden');
        boxes.forEach(b => {
            b.value = '';
            b.classList.remove('filled');
        });
        boxes[0].focus();
    }
};

const handleFinalReset = async () => {
    const newPassword  = document.getElementById('new-password-final').value;
    const confirmPass  = document.getElementById('confirm-password-final').value;
    const errEl        = document.getElementById('reset-error');
    errEl.classList.add('hidden');

    if (!newPassword) {
        errEl.textContent = 'Please enter a new password';
        errEl.classList.remove('hidden');
        return;
    }

    if (newPassword.length < 6) {
        errEl.textContent = 'Password must be at least 6 characters';
        errEl.classList.remove('hidden');
        return;
    }

    if (newPassword !== confirmPass) {
        errEl.textContent = 'Passwords do not match';
        errEl.classList.remove('hidden');
        return;
    }

    const btn = document.querySelector('#forgot-step-4 .btn-primary');
    btn.textContent = 'Resetting...';
    btn.disabled = true;

    try {
        const tokenData = await api.post('/auth/forgot-password', { email: forgotEmail });
        await api.post('/auth/reset-password', {
            email:       forgotEmail,
            token:       tokenData.resetToken,
            newPassword: newPassword
        });

        showTab('login');
        setTimeout(() => {
            const loginErr = document.getElementById('login-error');
            loginErr.textContent = 'Password reset successful! Please login with your new password.';
            loginErr.style.background  = 'var(--success-light)';
            loginErr.style.color       = 'var(--success)';
            loginErr.style.borderLeft  = '3px solid var(--success)';
            loginErr.classList.remove('hidden');
        }, 100);

    } catch (error) {
        errEl.textContent = error.message;
        errEl.classList.remove('hidden');
        btn.textContent = 'Reset Password';
        btn.disabled = false;
    }
};