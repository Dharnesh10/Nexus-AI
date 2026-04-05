const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');

// @PATCH /api/users/preferences - Update user preferences
router.patch('/preferences', protect, async (req, res, next) => {
  try {
    const { theme, defaultModel } = req.body;
    const update = {};
    if (theme) update['preferences.theme'] = theme;
    if (defaultModel) update['preferences.defaultModel'] = defaultModel;

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true });
    res.json({ success: true, data: user.preferences });
  } catch (error) {
    next(error);
  }
});

// @PATCH /api/users/profile - Update profile (name, avatar)
router.patch('/profile', protect, async (req, res, next) => {
  try {
    const { name, avatar } = req.body;
    const update = {};
    if (name) update.name = name;
    if (avatar) update.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true });
    res.json({ success: true, data: { name: user.name, avatar: user.avatar } });
  } catch (error) {
    next(error);
  }
});

// @PATCH /api/users/password - Change password
router.patch('/password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (user.authProvider === 'google') {
      return res.status(400).json({ success: false, message: 'Google accounts cannot change password here.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

// @DELETE /api/users/memory - Clear AI memory
router.delete('/memory', protect, async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { memoryContext: '' });
    res.json({ success: true, message: 'AI memory cleared.' });
  } catch (error) {
    next(error);
  }
});

// @GET /api/users/rate-status - Get current rate limit status
router.get('/rate-status', protect, async (req, res, next) => {
  try {
    const PLANS = require('../config/plans');
    const effectivePlan = req.user.getEffectivePlan();
    const planConfig = PLANS[effectivePlan];
    const rateInfo = req.user.checkRateLimit(planConfig);

    res.json({
      success: true,
      data: {
        plan: effectivePlan,
        messagesPerHour: planConfig.messagesPerHour,
        used: req.user.rateLimit.messageCount,
        remaining: planConfig.messagesPerHour - req.user.rateLimit.messageCount,
        windowStart: req.user.rateLimit.windowStart,
        blockedUntil: req.user.rateLimit.blockedUntil,
        allowed: rateInfo.allowed
      }
    });
  } catch (error) {
    next(error);
  }
});

// @POST /api/users/dev-plan - Activate dev plan (development only)
router.post('/dev-plan', protect, async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ success: false, message: 'Not available in production.' });
    }
    await User.findByIdAndUpdate(req.user._id, { plan: 'dev', planExpiresAt: null });
    res.json({ success: true, message: 'Developer plan activated!' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;