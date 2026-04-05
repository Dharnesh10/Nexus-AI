const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Never return password in queries
  },
  avatar: {
    type: String,
    default: null
  },
  googleId: {
    type: String,
    sparse: true, // allows multiple null values
    default: null
  },
  authProvider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local'
  },
  plan: {
    type: String,
    enum: ['free', 'go', 'plus', 'pro', 'dev'],
    default: 'free'
  },
  planExpiresAt: {
    type: Date,
    default: null
  },
  planBilling: {
    type: String,
    enum: ['monthly', 'yearly', null],
    default: null
  },
  // Rate limiting per user
  rateLimit: {
    messageCount: { type: Number, default: 0 },
    windowStart: { type: Date, default: Date.now },
    blockedUntil: { type: Date, default: null }
  },
  // Image generation daily limit
  imageGenLimit: {
    count: { type: Number, default: 0 },
    resetAt: { type: Date, default: Date.now }
  },
  // User preferences
  preferences: {
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
    defaultModel: { type: String, default: 'gemini-2.0-flash-exp' }
  },
  // Memory/context for smarter replies (inspired by Claude Code architecture)
  memoryContext: {
    type: String,
    default: '',
    maxlength: 10000
  },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  lastLoginAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Check if plan is still valid
userSchema.methods.isPlanActive = function () {
  if (this.plan === 'free' || this.plan === 'dev') return true;
  if (!this.planExpiresAt) return false;
  return new Date() < this.planExpiresAt;
};

// Get effective plan (downgrade if expired)
userSchema.methods.getEffectivePlan = function () {
  if (!this.isPlanActive()) return 'free';
  return this.plan;
};

// Check rate limit (1 hour window)
userSchema.methods.checkRateLimit = function (planConfig) {
  const now = new Date();
  const windowMs = 60 * 60 * 1000; // 1 hour

  // Check if blocked
  if (this.rateLimit.blockedUntil && now < this.rateLimit.blockedUntil) {
    return {
      allowed: false,
      blockedUntil: this.rateLimit.blockedUntil,
      remaining: 0
    };
  }

  // Reset window if expired
  if (now - this.rateLimit.windowStart > windowMs) {
    this.rateLimit.messageCount = 0;
    this.rateLimit.windowStart = now;
    this.rateLimit.blockedUntil = null;
  }

  const limit = planConfig.messagesPerHour;
  if (this.rateLimit.messageCount >= limit) {
    // Block for remainder of hour
    const blockedUntil = new Date(this.rateLimit.windowStart.getTime() + windowMs);
    this.rateLimit.blockedUntil = blockedUntil;
    return { allowed: false, blockedUntil, remaining: 0 };
  }

  return {
    allowed: true,
    remaining: limit - this.rateLimit.messageCount - 1,
    blockedUntil: null
  };
};

module.exports = mongoose.model('User', userSchema);