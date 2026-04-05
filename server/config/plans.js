// Plan definitions for Nexus AI
const PLANS = {
  free: {
    name: 'Free',
    messagesPerHour: 10,
    imageGeneration: false,
    fileUpload: false,
    maxFileSize: 0, // MB
    memory: false,
    chatHistory: 7, // days
    priceMonthly: 0,
    priceYearly: 0,
    razorpayMonthlyPlanId: null,
    razorpayYearlyPlanId: null,
    features: [
      'Basic AI chat',
      '10 messages per hour',
      'No image generation',
      '7 days chat history'
    ]
  },
  go: {
    name: 'Go',
    messagesPerHour: 50,
    imageGeneration: true,
    imageGenerationPerDay: 20,
    fileUpload: true,
    maxFileSize: 10, // MB
    memory: true,
    chatHistory: 30,
    priceMonthly: 399,
    priceYearly: 3990,
    razorpayMonthlyPlanId: 'plan_go_monthly', // Set your Razorpay plan IDs
    razorpayYearlyPlanId: 'plan_go_yearly',
    features: [
      '50 messages per hour',
      'Image generation (20/day)',
      '10MB file uploads',
      '30 days chat history',
      'Memory enabled'
    ]
  },
  plus: {
    name: 'Plus',
    messagesPerHour: 200,
    imageGeneration: true,
    imageGenerationPerDay: 100,
    fileUpload: true,
    maxFileSize: 50, // MB
    memory: true,
    chatHistory: 365,
    priceMonthly: 1999,
    priceYearly: 19990,
    razorpayMonthlyPlanId: 'plan_plus_monthly',
    razorpayYearlyPlanId: 'plan_plus_yearly',
    features: [
      '200 messages per hour',
      'Image generation (100/day)',
      '50MB file uploads',
      '1 year chat history',
      'Priority responses',
      'Advanced memory'
    ]
  },
  pro: {
    name: 'Pro',
    messagesPerHour: 9999,
    imageGeneration: true,
    imageGenerationPerDay: 9999,
    fileUpload: true,
    maxFileSize: 100, // MB
    memory: true,
    chatHistory: -1, // unlimited
    priceMonthly: 19900,
    priceYearly: 199000,
    razorpayMonthlyPlanId: 'plan_pro_monthly',
    razorpayYearlyPlanId: 'plan_pro_yearly',
    features: [
      'Unlimited messages',
      'Unlimited image generation',
      '100MB file uploads',
      'Unlimited chat history',
      'Fastest responses',
      'All features included'
    ]
  },
  // DEV plan - free premium for development testing
  dev: {
    name: 'Developer',
    messagesPerHour: 9999,
    imageGeneration: true,
    imageGenerationPerDay: 9999,
    fileUpload: true,
    maxFileSize: 100,
    memory: true,
    chatHistory: -1,
    priceMonthly: 0,
    priceYearly: 0,
    razorpayMonthlyPlanId: null,
    razorpayYearlyPlanId: null,
    features: ['All Pro features free for development']
  }
};

module.exports = PLANS;