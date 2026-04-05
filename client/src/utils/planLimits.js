// Frontend plan limits mirror (keep in sync with server/config/plans.js)
const PLAN_LIMITS = {
  free: {
    messagesPerHour: 10,
    imageGeneration: false,
    fileUpload: false,
    maxFileSize: 0,
    memory: false,
    chatHistory: 7
  },
  go: {
    messagesPerHour: 50,
    imageGeneration: true,
    imageGenerationPerDay: 20,
    fileUpload: true,
    maxFileSize: 10,
    memory: true,
    chatHistory: 30
  },
  plus: {
    messagesPerHour: 200,
    imageGeneration: true,
    imageGenerationPerDay: 100,
    fileUpload: true,
    maxFileSize: 50,
    memory: true,
    chatHistory: 365
  },
  pro: {
    messagesPerHour: 9999,
    imageGeneration: true,
    imageGenerationPerDay: 9999,
    fileUpload: true,
    maxFileSize: 100,
    memory: true,
    chatHistory: -1
  },
  dev: {
    messagesPerHour: 9999,
    imageGeneration: true,
    imageGenerationPerDay: 9999,
    fileUpload: true,
    maxFileSize: 100,
    memory: true,
    chatHistory: -1
  }
};

export default PLAN_LIMITS;