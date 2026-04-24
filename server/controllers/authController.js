const bcrypt = require('bcryptjs');
const userQueries = require('../db/userQueries');
const { seedPredefinedTags } = require('../db/seed');
const { generateToken } = require('../utils/jwt');
const { generateResetToken, getResetTokenExpiry } = require('../utils/resetToken');

// ── Register ────────────────────────────────────────────
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ 
                error: 'Name, email and password are required' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                error: 'Password must be at least 6 characters' 
            });
        }

        const existingUser = userQueries.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({ 
                error: 'Email already registered' 
            });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = userQueries.createUser(name, email, passwordHash);
        const userId = result.lastInsertRowid;

        seedPredefinedTags(userId);

        const token = generateToken(userId);

        res.status(201).json({
            message: 'Account created successfully',
            token,
            user: { id: userId, name, email }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ── Login ───────────────────────────────────────────────
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ 
                error: 'Email and password are required' 
            });
        }

        const user = userQueries.findByEmail(email);
        if (!user) {
            return res.status(401).json({ 
                error: 'Invalid email or password' 
            });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ 
                error: 'Invalid email or password' 
            });
        }

        const token = generateToken(user.id);

        res.json({
            message: 'Login successful',
            token,
            user: { id: user.id, name: user.name, email: user.email }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ── Forgot Password ─────────────────────────────────────
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        const user = userQueries.findByEmail(email);
        if (!user) {
            return res.status(404).json({ error: 'No account with that email' });
        }

        const resetToken = generateResetToken();
        const expiry = getResetTokenExpiry();

        userQueries.updateResetToken(email, resetToken, expiry);

        res.json({
            message: 'Password reset token generated',
            resetToken
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ── Reset Password ──────────────────────────────────────
const resetPassword = async (req, res) => {
    try {
        const { email, token, newPassword } = req.body;

        if (!email || !token || !newPassword) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const user = userQueries.findByEmail(email);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (user.reset_token !== token) {
            return res.status(400).json({ error: 'Invalid reset token' });
        }

        if (Date.now() > user.reset_token_expiry) {
            return res.status(400).json({ error: 'Reset token has expired' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(newPassword, salt);

        userQueries.updatePassword(email, passwordHash);

        res.json({ message: 'Password reset successful' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ── Get Current User ────────────────────────────────────
const getMe = (req, res) => {
    res.json({
        user: {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email
        }
    });
};

// ── Delete Account ──────────────────────────────────────
const deleteAccount = async (req, res) => {
    try {
        userQueries.deleteUser(req.user.id);
        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


module.exports = {
    register,
    login,
    forgotPassword,
    resetPassword,
    getMe,
    deleteAccount,
    
};