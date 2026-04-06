const express = require('express');
const router = express.Router();
const {
  getChats, createChat, getChat, deleteChat, deleteAllChats,
  renameChat, togglePin, shareChat, unshareChat, getSharedChat
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

// ✅ Public route FIRST (before protect middleware)
router.get('/shared/:shareId', getSharedChat);

// ✅ Protected routes
router.use(protect);

router.get('/', getChats);
router.post('/', createChat);
router.delete('/', deleteAllChats);
router.get('/:id', getChat);
router.delete('/:id', deleteChat);
router.patch('/:id/rename', renameChat);
router.patch('/:id/pin', togglePin);
router.post('/:id/share', shareChat);
router.delete('/:id/share', unshareChat);

module.exports = router;