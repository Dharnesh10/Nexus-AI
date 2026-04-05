const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const User = require('../models/User');
const PLANS = require('../config/plans');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// @POST /api/payments/create-order
exports.createOrder = async (req, res, next) => {
  try {
    const { plan, billing } = req.body;

    if (!plan || !billing) {
      return res.status(400).json({ success: false, message: 'Plan and billing cycle required.' });
    }

    const planConfig = PLANS[plan];
    if (!planConfig || plan === 'free' || plan === 'dev') {
      return res.status(400).json({ success: false, message: 'Invalid plan selected.' });
    }

    const amount = billing === 'yearly' ? planConfig.priceYearly : planConfig.priceMonthly;

    const order = await razorpay.orders.create({
      amount: amount * 100, // Convert to paise
      currency: 'INR',
      receipt: `nexus_${req.user._id}_${Date.now()}`,
      notes: {
        userId: req.user._id.toString(),
        plan,
        billing,
        userEmail: req.user.email
      }
    });

    // Save order to DB
    await Payment.create({
      user: req.user._id,
      orderId: order.id,
      plan,
      billing,
      amount: amount * 100,
      currency: 'INR',
      status: 'created',
      notes: order.notes
    });

    res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        prefill: {
          name: req.user.name,
          email: req.user.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @POST /api/payments/verify
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // Find and update payment
    const payment = await Payment.findOne({ orderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const planConfig = PLANS[payment.plan];
    const now = new Date();
    const expiresAt = new Date(now);

    if (payment.billing === 'yearly') {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    }

    payment.paymentId = razorpay_payment_id;
    payment.signature = razorpay_signature;
    payment.status = 'paid';
    payment.planValidUntil = expiresAt;
    await payment.save();

    // Update user plan
    await User.findByIdAndUpdate(payment.user, {
      plan: payment.plan,
      planExpiresAt: expiresAt,
      planBilling: payment.billing
    });

    res.json({
      success: true,
      message: `Successfully upgraded to ${planConfig.name} plan!`,
      data: {
        plan: payment.plan,
        expiresAt,
        billing: payment.billing
      }
    });
  } catch (error) {
    next(error);
  }
};

// @GET /api/payments/history
exports.getPaymentHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('-signature -notes');

    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};

// @GET /api/plans - Get all plans (public)
exports.getPlans = async (req, res) => {
  const publicPlans = Object.entries(PLANS)
    .filter(([key]) => !['dev'].includes(key)) // Hide dev plan from public
    .map(([key, plan]) => ({
      id: key,
      name: plan.name,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      features: plan.features,
      messagesPerHour: plan.messagesPerHour,
      imageGeneration: plan.imageGeneration,
      fileUpload: plan.fileUpload,
      memory: plan.memory
    }));

  res.json({ success: true, data: publicPlans });
};