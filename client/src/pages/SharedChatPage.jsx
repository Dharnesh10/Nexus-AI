import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, Lock } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { chatAPI } from '../api/api';
import { format } from 'date-fns';

function MessageView({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex items-start gap-3 py-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
        isUser ? 'bg-nexus-600/30 text-nexus-300' : 'bg-nexus-gradient text-white'
      }`}>
        {isUser ? 'U' : 'N'}
      </div>
      <div className={`max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={isUser ? 'msg-user' : 'msg-assistant'}>
          {isUser ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="markdown-content text-sm text-gray-200">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return match ? (
                      <SyntaxHighlighter style={oneDark} language={match[1]} PreTag="div">
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className="bg-nexus-950 text-nexus-300 px-1.5 py-0.5 rounded text-sm font-mono">
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
        {message.generatedImages?.map((img, i) => (
          <img key={i} src={img.url} alt={img.prompt} className="mt-2 rounded-xl max-w-sm border border-border" />
        ))}
        <span className="text-xs text-gray-600 mt-1">
          {format(new Date(message.createdAt), 'MMM d, h:mm a')}
        </span>
      </div>
    </div>
  );
}

export default function SharedChatPage() {
  const { shareId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchShared = async () => {
      try {
        const res = await chatAPI.getShared(shareId);
        setData(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Chat not found');
      } finally {
        setLoading(false);
      }
    };
    fetchShared();
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-nexus-gradient flex items-center justify-center animate-pulse">
            <Sparkles size={20} className="text-white" />
          </div>
          <div className="flex gap-1">
            <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 mx-auto mb-4 flex items-center justify-center">
            <Lock size={28} className="text-red-400" />
          </div>
          <h1 className="text-xl font-display font-bold text-white mb-2">Chat not available</h1>
          <p className="text-gray-400 mb-6">{error}</p>
          <Link to="/" className="btn-primary px-6 py-3 inline-flex items-center gap-2">
            <ArrowLeft size={16} /> Go to Nexus AI
          </Link>
        </motion.div>
      </div>
    );
  }

  const { chat, messages } = data;

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-surface/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-nexus-gradient flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white truncate max-w-xs">{chat.title}</h1>
              <p className="text-xs text-gray-500">
                Shared by {chat.user?.name} · {messages.length} messages
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="text-xs bg-nexus-600/20 hover:bg-nexus-600/30 border border-nexus-600/30 text-nexus-300 px-3 py-1.5 rounded-lg transition-colors"
          >
            Try Nexus AI
          </Link>
        </div>
      </div>

      {/* Messages */}
      <div className="max-w-3xl mx-auto px-6 py-6 space-y-1">
        {messages.map((msg, i) => (
          <MessageView key={msg._id || i} message={msg} />
        ))}
      </div>

      {/* CTA footer */}
      <div className="max-w-3xl mx-auto px-6 pb-12 mt-8">
        <div className="glass-card p-6 text-center">
          <p className="text-gray-300 mb-4">Want to start your own AI conversations?</p>
          <Link to="/auth" className="btn-primary px-6 py-2.5 inline-flex items-center gap-2">
            <Sparkles size={16} /> Start Chatting Free
          </Link>
        </div>
      </div>
    </div>
  );
}