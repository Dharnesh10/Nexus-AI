import { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Image, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import useChatStore from '../../context/chatStore';
import useAuthStore from '../../context/authStore';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import RateLimitBanner from './RateLimitBanner';

function WelcomeScreen({ onNewChat }) {
  const { user } = useAuthStore();
  const firstName = user?.name?.split(' ')[0] || 'there';

  const starters = [
    { icon: '✍️', text: 'Write a professional email about project delays' },
    { icon: '🐍', text: 'Explain Python decorators with examples' },
    { icon: '🎨', text: 'Generate an image of a futuristic cityscape' },
    { icon: '📊', text: 'Analyze pros and cons of MERN vs Django' },
    { icon: '🧠', text: 'Help me brainstorm startup ideas in AI' },
    { icon: '🔍', text: 'Summarize the key concepts of machine learning' },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-2xl"
      >
        {/* Logo & greeting */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-nexus-gradient mx-auto mb-4 flex items-center justify-center shadow-lg shadow-nexus-600/30">
            <Sparkles size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white mb-2">
            Hello, <span className="gradient-text">{firstName}</span>
          </h1>
          <p className="text-gray-400 text-base">How can I help you today?</p>
        </div>

        {/* Starter prompts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {starters.map((s, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 + 0.2 }}
              onClick={() => onNewChat(s.text)}
              className="glass-card p-4 text-left hover:border-nexus-600/40 hover:bg-nexus-600/5 transition-all duration-200 group cursor-pointer"
            >
              <span className="text-xl mb-2 block">{s.icon}</span>
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors leading-snug">{s.text}</span>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="flex items-start gap-3 px-4 py-2"
    >
      <div className="w-8 h-8 rounded-full bg-nexus-gradient flex items-center justify-center shrink-0 text-xs font-bold text-white">
        N
      </div>
      <div className="msg-assistant flex items-center gap-1.5 py-3.5">
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
      </div>
    </motion.div>
  );
}

export default function ChatWindow() {
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const { user } = useAuthStore();
  const {
    activeChatId, messages, isSending, rateLimit,
    sendMessage, generateImage, createChat, newChat
  } = useChatStore();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSend = async (content, attachments, isImageMode) => {
    try {
      let chatId = activeChatId;

      // Create new chat if none active
      if (!chatId) {
        const chat = await createChat(isImageMode ? 'image' : 'chat');
        chatId = chat._id;
        navigate(`/chat/${chatId}`, { replace: true });
      }

      if (isImageMode) {
        await generateImage(chatId, content);
      } else {
        await sendMessage(chatId, content, attachments);
      }
    } catch (error) {
      const errData = error.response?.data;
      if (errData?.code === 'RATE_LIMIT_EXCEEDED') {
        const until = new Date(errData.blockedUntil);
        const timeStr = until.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        toast.error(`Message limit reached. You can chat again at ${timeStr}`, { duration: 6000 });
      } else if (errData?.code === 'PLAN_LIMIT') {
        toast.error(errData.message + ' — Upgrade your plan!', { duration: 5000 });
        navigate('/plans');
      } else {
        toast.error(errData?.message || 'Something went wrong. Please try again.');
      }
    }
  };

  const handleStarterClick = async (text) => {
    await handleSend(text, [], false);
  };

  const isRateLimited = rateLimit && rateLimit.remaining === 0;

  return (
    <div className="flex flex-col h-full">
      {/* Rate limit banner */}
      {isRateLimited && <RateLimitBanner plan={user?.plan} />}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        {!activeChatId && messages.length === 0 ? (
          <WelcomeScreen onNewChat={handleStarterClick} />
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-1">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <MessageBubble
                  key={msg._id || idx}
                  message={msg}
                  isLast={idx === messages.length - 1}
                />
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            <AnimatePresence>
              {isSending && <TypingIndicator />}
            </AnimatePresence>

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-border bg-surface/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto">
          <ChatInput
            onSend={handleSend}
            disabled={isSending}
            userPlan={user?.plan}
          />
          <p className="text-center text-xs text-gray-600 pb-3">
            Nexus AI can make mistakes. Verify important info.
          </p>
        </div>
      </div>
    </div>
  );
}