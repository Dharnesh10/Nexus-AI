const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const protect = async (req, res, next) => {
  try {
    let token;

    // Get token from header or cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Access denied. Please log in.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or account deactivated.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please log in again.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

// Optional auth - does not fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    req.user = user || null;
    next();
  } catch (error) {
    req.user = null;
    next();
  }
};

// Rate limit middleware (check user plan limits)
const checkRateLimit = async (req, res, next) => {
  if (!req.user) return next();

  const PLANS = require('../config/plans');
  const effectivePlan = req.user.getEffectivePlan();
  const planConfig = PLANS[effectivePlan];

  const result = req.user.checkRateLimit(planConfig);

  if (!result.allowed) {
    return res.status(429).json({
      success: false,
      message: 'Rate limit reached',
      code: 'RATE_LIMIT_EXCEEDED',
      blockedUntil: result.blockedUntil,
      plan: effectivePlan,
      upgradeRequired: effectivePlan === 'free'
    });
  }

  // Increment message count
  req.user.rateLimit.messageCount += 1;
  await req.user.save();

  req.rateInfo = { remaining: result.remaining, plan: effectivePlan };
  next();
};

module.exports = { protect, optionalAuth, checkRateLimit };