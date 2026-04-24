require('dotenv').config();

const config = {
    port: process.env.PORT || 5000,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    dbPath: process.env.DB_PATH || './server/db/sitetrackr.db',
    nodeEnv: process.env.NODE_ENV || 'development',
};

const required = ['JWT_SECRET'];
required.forEach((key) => {
    if (!process.env[key]) {
        console.error(`Missing required environment variable: ${key}`);
        process.exit(1);
    }
});

module.exports = config;