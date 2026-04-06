const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    default: 'New Chat',
    maxlength: [200, 'Title too long']
  },
  summary: {
    type: String,
    default: '',
    maxlength: 500
  },
  model: {
    type: String,
    default: 'gemini-2.0-flash-lite'  // ✅ changed from gemini-2.0-flash-exp
  },
  contextBuffer: {
    type: String,
    default: '',
    maxlength: 20000
  },
  messageCount: {
    type: Number,
    default: 0
  },
  isShared: {
    type: Boolean,
    default: false
  },
  shareId: {
    type: String,
    default: null
    // ✅ NO unique, NO sparse here - handled below
  },
  sharedAt: {
    type: Date,
    default: null
  },
  type: {
    type: String,
    enum: ['chat', 'image'],
    default: 'chat'
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  tags: [{ type: String }],
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  autoIndex: false  // ✅ prevent auto index creation
});

// ✅ Only these indexes - NO shareId unique index
chatSchema.index({ user: 1, createdAt: -1 });
chatSchema.index({ user: 1, isDeleted: 1, lastMessageAt: -1 });

chatSchema.methods.softDelete = function () {
  this.isDeleted = true;
  return this.save();
};

chatSchema.statics.groupByDate = async function (userId) {
  const chats = await this.find({
    user: userId,
    isDeleted: false
  }).sort({ lastMessageAt: -1 }).select('title summary lastMessageAt isPinned type shareId isShared');

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const lastWeek = new Date(today.getTime() - 7 * 86400000);
  const lastMonth = new Date(today.getTime() - 30 * 86400000);

  const groups = {
    pinned: [],
    today: [],
    yesterday: [],
    last7Days: [],
    last30Days: [],
    older: []
  };

  chats.forEach(chat => {
    if (chat.isPinned) {
      groups.pinned.push(chat);
      return;
    }
    const msgDate = new Date(chat.lastMessageAt);
    if (msgDate >= today) groups.today.push(chat);
    else if (msgDate >= yesterday) groups.yesterday.push(chat);
    else if (msgDate >= lastWeek) groups.last7Days.push(chat);
    else if (msgDate >= lastMonth) groups.last30Days.push(chat);
    else groups.older.push(chat);
  });

  return groups;
};

module.exports = mongoose.model('Chat', chatSchema);