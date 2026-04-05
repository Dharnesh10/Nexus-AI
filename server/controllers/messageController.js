const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const aiService = require('../services/aiService');
const PLANS = require('../config/plans');

// @POST /api/messages/:chatId - Send message and get AI response
exports.sendMessage = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { content, attachments = [] } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required.' });
    }

    // Verify chat ownership
    let chat = await Chat.findOne({
      _id: chatId,
      user: req.user._id,
      isDeleted: false
    });

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found.' });
    }

    // Check plan feature access for attachments
    const effectivePlan = req.user.getEffectivePlan();
    const planConfig = PLANS[effectivePlan];

    if (attachments.length > 0 && !planConfig.fileUpload) {
      return res.status(403).json({
        success: false,
        message: 'File uploads require a paid plan.',
        code: 'PLAN_LIMIT',
        upgradeRequired: true
      });
    }

    // Save user message
    const userMessage = await Message.create({
      chat: chat._id,
      user: req.user._id,
      role: 'user',
      content: content.trim(),
      attachments: attachments.map(a => ({
        url: a.url,
        type: a.type,
        name: a.name,
        size: a.size,
        mimeType: a.mimeType
      })),
      model: chat.model
    });

    // Get conversation history (last 20 messages for context)
    const history = await Message.find({
      chat: chat._id,
      isDeleted: false
    }).sort({ createdAt: -1 }).limit(20).sort({ createdAt: 1 });

    // Call AI service
    const aiResponse = await aiService.sendChatMessage({
      messages: history,
      userMessage: content.trim(),
      attachments: attachments.filter(a => a.base64), // Only pass base64 for inline images
      contextBuffer: chat.contextBuffer,
      memoryContext: planConfig.memory ? req.user.memoryContext : ''
    });

    // Save assistant message
    const assistantMessage = await Message.create({
      chat: chat._id,
      user: req.user._id,
      role: 'assistant',
      content: aiResponse.content,
      tokens: aiResponse.tokens,
      model: aiResponse.model,
      metadata: { processingTime: aiResponse.processingTime }
    });

    // Update chat metadata
    const updateData = {
      lastMessageAt: new Date(),
      $inc: { messageCount: 2 }
    };

    // Auto-generate title on first message
    if (chat.messageCount === 0) {
      const title = await aiService.generateChatTitle(content.trim());
      updateData.title = title;
    }

    // Context compression every 20 messages (inspired by Claude Code AutoCompact)
    if (chat.messageCount > 0 && chat.messageCount % 20 === 0) {
      const allMessages = await Message.find({ chat: chat._id, isDeleted: false })
        .sort({ createdAt: 1 })
        .limit(30);
      const compressed = await aiService.compressContext(allMessages);
      if (compressed) updateData.contextBuffer = compressed;
    }

    await Chat.findByIdAndUpdate(chat._id, updateData);

    // Update user memory context every 5 messages (if plan supports it)
    if (planConfig.memory && chat.messageCount % 5 === 0) {
      const recentMessages = [userMessage, assistantMessage];
      const updatedMemory = await aiService.updateMemoryContext(
        req.user.memoryContext || '',
        recentMessages
      );
      await User.findByIdAndUpdate(req.user._id, { memoryContext: updatedMemory });
    }

    res.json({
      success: true,
      data: {
        userMessage,
        assistantMessage,
        rateInfo: req.rateInfo
      }
    });
  } catch (error) {
    next(error);
  }
};

// @POST /api/messages/:chatId/generate-image - Generate image
exports.generateImage = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { prompt } = req.body;

    if (!prompt) return res.status(400).json({ success: false, message: 'Prompt required.' });

    const effectivePlan = req.user.getEffectivePlan();
    const planConfig = PLANS[effectivePlan];

    if (!planConfig.imageGeneration) {
      return res.status(403).json({
        success: false,
        message: 'Image generation requires a paid plan.',
        code: 'PLAN_LIMIT',
        upgradeRequired: true
      });
    }

    // Check daily image limit
    const now = new Date();
    const resetAt = new Date(req.user.imageGenLimit.resetAt);
    if (now - resetAt > 24 * 60 * 60 * 1000) {
      await User.findByIdAndUpdate(req.user._id, {
        'imageGenLimit.count': 0,
        'imageGenLimit.resetAt': now
      });
      req.user.imageGenLimit.count = 0;
    }

    if (req.user.imageGenLimit.count >= planConfig.imageGenerationPerDay) {
      return res.status(429).json({
        success: false,
        message: `Daily image limit (${planConfig.imageGenerationPerDay}) reached. Try again tomorrow.`,
        code: 'IMAGE_LIMIT'
      });
    }

    const chat = await Chat.findOne({ _id: chatId, user: req.user._id, isDeleted: false });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    // Save user prompt message
    await Message.create({
      chat: chat._id,
      user: req.user._id,
      role: 'user',
      content: `Generate an image: ${prompt}`,
      model: 'gemini-2.0-flash-exp-image-generation'
    });

    const result = await aiService.generateImage(prompt);

    // Save AI response message with generated images
    const assistantMessage = await Message.create({
      chat: chat._id,
      user: req.user._id,
      role: 'assistant',
      content: result.textResponse || 'Here is your generated image:',
      generatedImages: result.images.map(img => ({
        url: `data:${img.mimeType};base64,${img.base64}`,
        prompt,
        revisedPrompt: prompt
      })),
      model: 'gemini-2.0-flash-exp-image-generation'
    });

    await Chat.findByIdAndUpdate(chatId, {
      lastMessageAt: new Date(),
      $inc: { messageCount: 2 }
    });

    // Increment image gen count
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'imageGenLimit.count': 1 }
    });

    res.json({ success: true, data: assistantMessage });
  } catch (error) {
    next(error);
  }
};

// @GET /api/messages/:chatId - Get messages for a chat (paginated)
exports.getMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const chat = await Chat.findOne({ _id: chatId, user: req.user._id, isDeleted: false });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const [messages, total] = await Promise.all([
      Message.find({ chat: chatId, isDeleted: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-__v'),
      Message.countDocuments({ chat: chatId, isDeleted: false })
    ]);

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};