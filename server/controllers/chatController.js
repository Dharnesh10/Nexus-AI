const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { v4: uuidv4 } = require('uuid');

// @GET /api/chats - Get all user chats grouped by date
exports.getChats = async (req, res, next) => {
  try {
    const groups = await Chat.groupByDate(req.user._id);
    res.json({ success: true, data: groups });
  } catch (error) {
    next(error);
  }
};

// @POST /api/chats - Create new chat
exports.createChat = async (req, res, next) => {
  try {
    const { title, type = 'chat' } = req.body;
    const chat = await Chat.create({
      user: req.user._id,
      title: title || 'New Chat',
      type
    });
    res.status(201).json({ success: true, data: chat });
  } catch (error) {
    next(error);
  }
};

// @GET /api/chats/:id - Get single chat with messages
exports.getChat = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: false
    });

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found.' });
    }

    const messages = await Message.find({
      chat: chat._id,
      isDeleted: false
    }).sort({ createdAt: 1 }).select('-__v');

    res.json({ success: true, data: { chat, messages } });
  } catch (error) {
    next(error);
  }
};

// @DELETE /api/chats/:id - Soft delete chat
exports.deleteChat = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found.' });
    }
    await chat.softDelete();
    res.json({ success: true, message: 'Chat deleted.' });
  } catch (error) {
    next(error);
  }
};

// @DELETE /api/chats - Delete all user chats
exports.deleteAllChats = async (req, res, next) => {
  try {
    await Chat.updateMany(
      { user: req.user._id, isDeleted: false },
      { isDeleted: true }
    );
    res.json({ success: true, message: 'All chats deleted.' });
  } catch (error) {
    next(error);
  }
};

// @PATCH /api/chats/:id/rename - Rename chat
exports.renameChat = async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title required.' });

    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title },
      { new: true }
    );

    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    res.json({ success: true, data: chat });
  } catch (error) {
    next(error);
  }
};

// @PATCH /api/chats/:id/pin - Toggle pin
exports.togglePin = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    chat.isPinned = !chat.isPinned;
    await chat.save();
    res.json({ success: true, data: chat });
  } catch (error) {
    next(error);
  }
};

// @POST /api/chats/:id/share - Generate share link
exports.shareChat = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id, isDeleted: false });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    if (!chat.shareId) {
      chat.shareId = uuidv4();
      chat.isShared = true;
      chat.sharedAt = new Date();
      await chat.save();
    }

    const shareUrl = `${process.env.CLIENT_URL}/share/${chat.shareId}`;
    res.json({ success: true, shareId: chat.shareId, shareUrl });
  } catch (error) {
    next(error);
  }
};

// @DELETE /api/chats/:id/share - Remove share
exports.unshareChat = async (req, res, next) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isShared: false, shareId: null, sharedAt: null },
      { new: true }
    );
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    res.json({ success: true, message: 'Share link removed.' });
  } catch (error) {
    next(error);
  }
};

// @GET /api/chats/shared/:shareId - View shared chat (public)
exports.getSharedChat = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({
      shareId: req.params.shareId,
      isShared: true,
      isDeleted: false
    }).populate('user', 'name avatar');

    if (!chat) {
      return res.status(404).json({ success: false, message: 'Shared chat not found or link revoked.' });
    }

    const messages = await Message.find({
      chat: chat._id,
      isDeleted: false
    }).sort({ createdAt: 1 }).select('-__v');

    res.json({ success: true, data: { chat, messages } });
  } catch (error) {
    next(error);
  }
};