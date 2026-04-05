import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Paperclip, Image, X, Loader2,
  Mic, ChevronDown, Wand2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadAPI } from '../../api/api';
import useAuthStore from '../../context/authStore';
import PLAN_LIMITS from '../../utils/planLimits';

export default function ChatInput({ onSend, disabled, userPlan = 'free' }) {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isImageMode, setIsImageMode] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const planLimits = PLAN_LIMITS[userPlan] || PLAN_LIMITS.free;
  const canUploadFiles = planLimits.fileUpload;
  const canGenerateImages = planLimits.imageGeneration;

  const autoResize = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  };

  const handleInput = (e) => {
    setText(e.target.value);
    autoResize();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    if (isImageMode && !canGenerateImages) {
      toast.error('Image generation requires a paid plan. Upgrade to Go or higher!');
      return;
    }

    setText('');
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    await onSend(trimmed, attachments, isImageMode);
  };

  const handleFileSelect = async (files) => {
    if (!canUploadFiles) {
      toast.error('File uploads require a paid plan. Upgrade to Go or higher!');
      return;
    }
    const file = files[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const { data } = await uploadAPI.uploadFile(file, setUploadProgress);
      setAttachments(prev => [...prev, data.data]);
      toast.success('File uploaded!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [canUploadFiles]);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = () => setIsDragOver(false);

  const removeAttachment = (idx) => setAttachments(prev => prev.filter((_, i) => i !== idx));

  const canSend = text.trim().length > 0 && !disabled && !uploading;

  return (
    <div className="p-4">
      {/* Drag overlay */}
      <AnimatePresence>
        {isDragOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-nexus-600/10 border-2 border-dashed border-nexus-500 rounded-2xl m-4"
          >
            <p className="text-nexus-300 font-medium">Drop file here</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachments preview */}
      <AnimatePresence>
        {attachments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap gap-2 mb-3"
          >
            {attachments.map((att, i) => (
              <div key={i} className="relative group">
                {att.type === 'image' ? (
                  <img src={att.url} alt={att.name} className="w-16 h-16 rounded-xl object-cover border border-border" />
                ) : (
                  <div className="flex items-center gap-2 bg-surface-50 border border-border rounded-xl px-3 py-2 text-sm text-gray-300 max-w-[160px]">
                    <Paperclip size={13} />
                    <span className="truncate">{att.name}</span>
                  </div>
                )}
                <button
                  onClick={() => removeAttachment(i)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={10} className="text-white" />
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload progress */}
      {uploading && (
        <div className="mb-3">
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
            <Loader2 size={13} className="animate-spin" />
            Uploading... {uploadProgress}%
          </div>
          <div className="w-full bg-surface-50 rounded-full h-1.5">
            <div
              className="bg-nexus-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Main input area */}
      <div
        className={`relative flex flex-col bg-surface-50 border rounded-2xl transition-all duration-200 ${
          isDragOver ? 'border-nexus-500' : 'border-border focus-within:border-nexus-600/60'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {/* Image mode badge */}
        <AnimatePresence>
          {isImageMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 px-4 pt-3 pb-0"
            >
              <div className="flex items-center gap-1.5 text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-full">
                <Wand2 size={11} />
                Image Generation Mode
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={isImageMode ? 'Describe the image you want to generate...' : 'Message Nexus AI... (Shift+Enter for new line)'}
          rows={1}
          disabled={disabled}
          className="w-full bg-transparent text-white placeholder-gray-600 px-4 py-3.5 text-sm resize-none focus:outline-none leading-relaxed disabled:opacity-50"
          style={{ maxHeight: '200px' }}
        />

        {/* Toolbar */}
        <div className="flex items-center justify-between px-3 pb-3 pt-1">
          <div className="flex items-center gap-1">
            {/* File upload */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!canUploadFiles || uploading}
              className={`p-2 rounded-xl transition-colors ${
                canUploadFiles
                  ? 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                  : 'text-gray-700 cursor-not-allowed'
              }`}
              title={canUploadFiles ? 'Attach file' : 'Upgrade to attach files'}
            >
              <Paperclip size={17} />
            </button>

            {/* Image generation toggle */}
            <button
              onClick={() => {
                if (!canGenerateImages) {
                  toast.error('Image generation requires a paid plan!');
                  return;
                }
                setIsImageMode(!isImageMode);
              }}
              className={`p-2 rounded-xl transition-colors ${
                isImageMode
                  ? 'bg-purple-500/20 text-purple-300'
                  : canGenerateImages
                    ? 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                    : 'text-gray-700 cursor-not-allowed'
              }`}
              title={canGenerateImages ? 'Toggle image generation' : 'Upgrade to generate images'}
            >
              <Image size={17} />
            </button>
          </div>

          {/* Character count + send button */}
          <div className="flex items-center gap-2">
            {text.length > 1000 && (
              <span className={`text-xs ${text.length > 4000 ? 'text-red-400' : 'text-gray-500'}`}>
                {text.length}/5000
              </span>
            )}
            <button
              onClick={handleSubmit}
              disabled={!canSend}
              className={`p-2.5 rounded-xl transition-all duration-200 ${
                canSend
                  ? 'bg-nexus-600 hover:bg-nexus-700 text-white shadow-sm shadow-nexus-600/30 active:scale-95'
                  : 'bg-surface-200 text-gray-600 cursor-not-allowed'
              }`}
            >
              {disabled ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*,.pdf,.txt,.csv,.doc,.docx"
        onChange={e => handleFileSelect(e.target.files)}
      />
    </div>
  );
}