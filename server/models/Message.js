const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  url: String,
  publicId: String, // Cloudinary public ID
  type: { type: String, enum: ['image', 'pdf', 'file'] },
  name: String,
  size: Number, // bytes
  mimeType: String
}, { _id: false });

const messageSchema = new mongoose.Schema({
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: [50000, 'Message too long']
  },
  // For image generation messages
  generatedImages: [{
    url: String,
    prompt: String,
    revisedPrompt: String
  }],
  // File attachments
  attachments: [attachmentSchema],
  // Token usage (for analytics)
  tokens: {
    prompt: { type: Number, default: 0 },
    completion: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  model: {
    type: String,
    default: 'gemini-2.0-flash-lite'  // ✅ changed
  },
  // Message metadata
  metadata: {
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    isError: { type: Boolean, default: false },
    errorMessage: { type: String, default: null },
    processingTime: { type: Number, default: 0 } // ms
  },
  isDeleted: { type: Boolean, default: false }
}, {
  timestamps: true
});

messageSchema.index({ chat: 1, createdAt: 1 });
messageSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);