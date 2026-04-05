const express = require('express');
const router = express.Router({ mergeParams: true });
const { sendMessage, generateImage, getMessages } = require('../controllers/messageController');
const { protect, checkRateLimit } = require('../middleware/auth');

router.use(protect);

router.get('/:chatId', getMessages);
router.post('/:chatId', checkRateLimit, sendMessage);
router.post('/:chatId/generate-image', checkRateLimit, generateImage);

module.exports = router;