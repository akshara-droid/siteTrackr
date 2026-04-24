const crypto = require('crypto');

const generateResetToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

const getResetTokenExpiry = () => {
    return Date.now() + 3600000;
};

module.exports = { generateResetToken, getResetTokenExpiry };