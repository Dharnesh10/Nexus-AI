const express = require('express');
const router = express.Router();
const { getPlans } = require('../controllers/paymentController');

router.get('/', getPlans);

module.exports = router;