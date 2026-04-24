const { verifyToken } = require('../utils/jwt');
const userQueries = require('../db/userQueries');

const protect = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                error: 'Not authorized, no token provided' 
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = verifyToken(token);
        const user = userQueries.findById(decoded.id);

        if (!user) {
            return res.status(401).json({ 
                error: 'Not authorized, user not found' 
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({ 
            error: 'Not authorized, invalid token' 
        });
    }
};

module.exports = { protect };