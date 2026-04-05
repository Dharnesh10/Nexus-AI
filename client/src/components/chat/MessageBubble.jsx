import { useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check, Download, User, Sparkles } from 'lucide-react';
import { format } from 'date-fns';

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
      title="Copy code"
    >
      {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
    </button>
  );
}

function CodeBlock({ children, className, ...props }) {
  const match = /language-(\w+)/.exec(className || '');
  const lang = match ? match[1] : '';
  const code = String(children).replace(/\n$/, '');

  if (match) {
    return (
      <div className="relative group my-3 rounded-xl overflow-hidden border border-border">
        {/* Language label */}
        <div className="flex items-center justify-between px-4 py-2 bg-surface-50 border-b border-border">
          <span className="text-xs text-gray-500 font-mono uppercase tracking-wide">{lang}</span>
          <CopyButton text={code} />
        </div>
        <SyntaxHighlighter
          style={oneDark}
          language={lang}
          PreTag="div"
          customStyle={{
            margin: 0,
            borderRadius: 0,
            background: '#12121a',
            padding: '1rem',
            fontSize: '0.8125rem',
            lineHeight: '1.6'
          }}
          {...props}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    );
  }

  return (
    <code className="bg-nexus-950 text-nexus-300 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
      {children}
    </code>
  );
}

function GeneratedImage({ img, index }) {
  const handleDownload = async () => {
    const a = document.createElement('a');
    a.href = img.url;
    a.download = `nexus-ai-image-${index + 1}.png`;
    a.click();
  };

  return (
    <div className="relative group mt-3 rounded-xl overflow-hidden border border-border max-w-sm">
      <img
        src={img.url}
        alt={img.prompt}
        className="w-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <button
          onClick={handleDownload}
          className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors backdrop-blur-sm"
        >
          <Download size={18} />
        </button>
      </div>
    </div>
  );
}

export default function MessageBubble({ message, isLast }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex items-start gap-3 py-2 px-2 group ${isUser ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
        isUser
          ? 'bg-nexus-600/30 text-nexus-300 border border-nexus-600/40'
          : 'bg-nexus-gradient text-white shadow-sm shadow-nexus-600/30'
      }`}>
        {isUser ? <User size={14} /> : <Sparkles size={14} />}
      </div>

      {/* Bubble */}
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%]`}>
        {/* Attachments (user side) */}
        {message.attachments?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.attachments.map((att, i) => (
              <div key={i} className="rounded-xl overflow-hidden border border-border">
                {att.type === 'image' ? (
                  <img src={att.url} alt={att.name} className="max-w-[200px] max-h-[200px] object-cover" />
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 bg-surface-50 text-sm text-gray-300">
                    <span>📎</span> {att.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Message content */}
        <div className={isUser ? 'msg-user' : 'msg-assistant'}>
          {isAssistant ? (
            <div className="markdown-content text-sm text-gray-200 leading-relaxed">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={{
                  code: CodeBlock,
                  pre: ({ children }) => <>{children}</>,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-gray-100 leading-relaxed whitespace-pre-wrap">{message.content}</p>
          )}
        </div>

        {/* Generated images */}
        {message.generatedImages?.map((img, i) => (
          <GeneratedImage key={i} img={img} index={i} />
        ))}

        {/* Footer: time + copy */}
        <div className={`flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity ${isUser ? 'flex-row-reverse' : ''}`}>
          <span className="text-xs text-gray-600">
            {message.createdAt ? format(new Date(message.createdAt), 'h:mm a') : ''}
          </span>
          {isAssistant && (
            <button
              onClick={handleCopy}
              className="p-1 rounded-md hover:bg-white/5 text-gray-600 hover:text-gray-400 transition-colors"
              title="Copy response"
            >
              {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
            </button>
          )}
          {message.metadata?.processingTime > 0 && (
            <span className="text-xs text-gray-700">
              {(message.metadata.processingTime / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}