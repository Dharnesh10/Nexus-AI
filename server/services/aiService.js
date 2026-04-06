const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Safety settings - permissive for general use
const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }
];

// System instruction for the AI persona
const SYSTEM_INSTRUCTION = `You are Nexus AI, a highly capable, helpful, and friendly AI assistant. 
You provide accurate, thoughtful, and detailed responses. 
You can help with coding, writing, analysis, math, creative work, and much more.
Be concise when appropriate and detailed when needed.
Use markdown formatting for code blocks, lists, and structured content.
If you don't know something, say so honestly rather than guessing.`;

/**
 * Convert stored messages to Gemini format
 */
const buildGeminiHistory = (messages) => {
  return messages
    .filter(m => m.role !== 'system')
    .map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
};

/**
 * Send a chat message with conversation history (memory-based)
 */
exports.sendChatMessage = async ({ messages, userMessage, attachments = [], contextBuffer = '', memoryContext = '' }) => {
  const startTime = Date.now();

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-lite',
      systemInstruction: SYSTEM_INSTRUCTION + (memoryContext ? `\n\nUser context: ${memoryContext}` : ''),
      safetySettings
    });

    // Build chat history from previous messages
    const history = buildGeminiHistory(messages.slice(0, -1)); // All except last

    const chat = model.startChat({ history });

    // Build content parts (text + optional images)
    const parts = [];

    // Add context buffer if exists (compressed past context)
    if (contextBuffer) {
      parts.push({ text: `[Previous context summary]: ${contextBuffer}\n\n` });
    }

    // Process attachments (images)
    for (const att of attachments) {
      if (att.type === 'image' && att.base64) {
        parts.push({
          inlineData: {
            mimeType: att.mimeType || 'image/jpeg',
            data: att.base64
          }
        });
      }
    }

    parts.push({ text: userMessage });

    const result = await chat.sendMessage(parts);
    const response = result.response;
    const text = response.text();

    const usage = response.usageMetadata || {};

    return {
      content: text,
      tokens: {
        prompt: usage.promptTokenCount || 0,
        completion: usage.candidatesTokenCount || 0,
        total: usage.totalTokenCount || 0
      },
      processingTime: Date.now() - startTime,
      model: 'gemini-2.0-flash-lite'
    };
  } catch (error) {
    console.error('Gemini chat error:', error);
    throw new Error(error.message || 'AI service error');
  }
};

/**
 * Generate image using Gemini Imagen (gemini-2.0-flash-lite supports image generation)
 */
exports.generateImage = async (prompt) => {
  try {
    // Use gemini-2.0-flash-lite for image generation with responseModalities
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-lite-preview-image-generation',
      generationConfig: {
        responseModalities: ['Text', 'Image']
      }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;

    const images = [];
    let textResponse = '';

    for (const part of response.candidates[0].content.parts) {
      if (part.text) {
        textResponse = part.text;
      } else if (part.inlineData) {
        images.push({
          base64: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
          prompt
        });
      }
    }

    return { images, textResponse };
  } catch (error) {
    console.error('Image generation error:', error);
    throw new Error('Image generation failed: ' + error.message);
  }
};

/**
 * Auto-generate chat title from first message
 */
exports.generateChatTitle = async (firstMessage) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const result = await model.generateContent(
      `Generate a short, descriptive title (max 6 words, no quotes) for a conversation that starts with: "${firstMessage.substring(0, 200)}". Return only the title.`
    );
    return result.response.text().trim().replace(/['"]/g, '').substring(0, 80);
  } catch {
    return firstMessage.substring(0, 50);
  }
};

/**
 * Compress conversation context (inspired by Claude Code AutoCompact)
 */
exports.compressContext = async (messages) => {
  try {
    if (messages.length < 10) return ''; // No compression needed

    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const conversationText = messages.map(m => `${m.role}: ${m.content}`).join('\n');

    const result = await model.generateContent(
      `Summarize this conversation in 2-3 sentences, preserving key decisions, facts, and context:\n\n${conversationText.substring(0, 8000)}`
    );
    return result.response.text().trim();
  } catch {
    return '';
  }
};

/**
 * Update user memory context (key facts about user)
 */
exports.updateMemoryContext = async (existingMemory, newMessages) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const recent = newMessages.slice(-4).map(m => `${m.role}: ${m.content}`).join('\n');

    const result = await model.generateContent(
      `Given existing user notes: "${existingMemory}"
And recent conversation: "${recent}"
Update and compress user notes to key facts only (max 200 words). Focus on: preferences, name, expertise, ongoing projects. Return only the notes.`
    );
    return result.response.text().trim();
  } catch {
    return existingMemory;
  }
};