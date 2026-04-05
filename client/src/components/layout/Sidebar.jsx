import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Trash2, Pin, Share2, MoreHorizontal,
  MessageSquare, Image, LogOut, Settings, CreditCard,
  Moon, Sun, X, Edit2, Check, ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../../context/authStore';
import useChatStore from '../../context/chatStore';

function ChatItem({ chat, isActive, onOpen, onDelete, onRename, onPin, onShare }) {
  const [showMenu, setShowMenu] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newTitle, setNewTitle] = useState(chat.title);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isRenaming) inputRef.current?.focus();
  }, [isRenaming]);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleRename = async () => {
    if (newTitle.trim() && newTitle !== chat.title) {
      await onRename(chat._id, newTitle.trim());
    }
    setIsRenaming(false);
  };

  return (
    <div
      className={`group relative flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all duration-150 ${
        isActive ? 'bg-nexus-600/20 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
      }`}
      onClick={() => !isRenaming && onOpen(chat._id)}
    >
      {/* Icon */}
      <div className="shrink-0">
        {chat.isPinned ? (
          <Pin size={13} className="text-nexus-400" />
        ) : chat.type === 'image' ? (
          <Image size={13} />
        ) : (
          <MessageSquare size={13} />
        )}
      </div>

      {/* Title */}
      {isRenaming ? (
        <input
          ref={inputRef}
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          onBlur={handleRename}
          onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setIsRenaming(false); }}
          className="flex-1 bg-transparent text-white text-sm outline-none border-b border-nexus-500"
          onClick={e => e.stopPropagation()}
        />
      ) : (
        <span className="flex-1 text-sm truncate">{chat.title || 'New Chat'}</span>
      )}

      {/* Context menu */}
      <div className="shrink-0 relative" ref={menuRef}>
        <button
          className={`p-1 rounded-lg transition-opacity ${showMenu ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} hover:bg-white/10`}
          onClick={e => { e.stopPropagation(); setShowMenu(!showMenu); }}
        >
          <MoreHorizontal size={14} />
        </button>

        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-0 top-7 z-50 w-44 bg-surface-50 border border-border rounded-xl shadow-2xl py-1 text-sm"
            >
              {[
                { label: 'Rename', icon: Edit2, action: () => { setIsRenaming(true); setShowMenu(false); } },
                { label: chat.isPinned ? 'Unpin' : 'Pin', icon: Pin, action: () => { onPin(chat._id); setShowMenu(false); } },
                { label: chat.isShared ? 'Unshare' : 'Share', icon: Share2, action: () => { onShare(chat._id, chat.isShared); setShowMenu(false); } },
                { label: 'Delete', icon: Trash2, action: () => { onDelete(chat._id); setShowMenu(false); }, danger: true },
              ].map(({ label, icon: Icon, action, danger }) => (
                <button
                  key={label}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/5 transition-colors ${danger ? 'text-red-400 hover:text-red-300' : 'text-gray-300 hover:text-white'}`}
                  onClick={e => { e.stopPropagation(); action(); }}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ChatGroup({ title, chats, activeChatId, onOpen, onDelete, onRename, onPin, onShare }) {
  const [collapsed, setCollapsed] = useState(false);
  if (!chats?.length) return null;
  return (
    <div className="mb-1">
      <button
        className="w-full flex items-center justify-between px-3 py-1 text-xs text-gray-500 hover:text-gray-400 transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span className="uppercase tracking-wider font-semibold">{title}</span>
        <ChevronDown size={11} className={`transition-transform ${collapsed ? '-rotate-90' : ''}`} />
      </button>
      <AnimatePresence>
        {!collapsed && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {chats.map(chat => (
              <ChatItem
                key={chat._id}
                chat={chat}
                isActive={activeChatId === chat._id}
                onOpen={onOpen}
                onDelete={onDelete}
                onRename={onRename}
                onPin={onPin}
                onShare={onShare}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sidebar() {
  const navigate = useNavigate();
  const { chatId } = useParams();
  const [searchQuery, setSearchQuery] = useState('');

  const { user, logout, updatePreferences } = useAuthStore();
  const {
    chatGroups, activeChatId, isLoadingChats,
    fetchChats, openChat, newChat, createChat,
    deleteChat, deleteAllChats, renameChat, togglePin, shareChat, unshareChat,
    sidebarOpen, toggleSidebar
  } = useChatStore();

  useEffect(() => { fetchChats(); }, []);

  useEffect(() => {
    if (chatId) openChat(chatId);
  }, [chatId]);

  const handleOpenChat = (id) => {
    openChat(id);
    navigate(`/chat/${id}`);
  };

  const handleNewChat = async () => {
    newChat();
    navigate('/');
  };

  const handleDelete = async (id) => {
    await deleteChat(id);
    toast.success('Chat deleted');
    if (activeChatId === id) navigate('/');
  };

  const handleShare = async (id, isCurrentlyShared) => {
    if (isCurrentlyShared) {
      await unshareChat(id);
      fetchChats();
      toast.success('Share link removed');
    } else {
      const result = await shareChat(id);
      await navigator.clipboard.writeText(result.shareUrl);
      toast.success('Share link copied to clipboard!');
      fetchChats();
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm('Delete ALL chat history? This cannot be undone.')) return;
    await deleteAllChats();
    navigate('/');
    toast.success('All chats deleted');
  };

  const toggleTheme = () => {
    const current = user?.preferences?.theme || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    updatePreferences({ theme: next });
    localStorage.setItem('nexus_theme', next);
    toast.success(`${next === 'dark' ? 'Dark' : 'Light'} mode enabled`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
    toast.success('Logged out successfully');
  };

  // Filter chats by search
  const filterGroup = (chats) => {
    if (!searchQuery) return chats;
    return chats?.filter(c => c.title?.toLowerCase().includes(searchQuery.toLowerCase())) || [];
  };

  const groupTitles = {
    pinned: '📌 Pinned',
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Previous 7 Days',
    last30Days: 'Previous 30 Days',
    older: 'Older'
  };

  const isDark = user?.preferences?.theme !== 'light';

  return (
    <>
      {/* Overlay for mobile */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={toggleSidebar}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`sidebar ${!sidebarOpen ? 'sidebar-closed' : ''}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-nexus-gradient flex items-center justify-center">
              <span className="text-sm font-display font-bold text-white">N</span>
            </div>
            <span className="font-display font-semibold text-white text-sm">Nexus AI</span>
          </div>
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="px-3 pt-3 pb-2">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center gap-2 bg-nexus-600/15 hover:bg-nexus-600/25 border border-nexus-600/30 text-nexus-300 hover:text-white rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 group"
          >
            <Plus size={16} className="group-hover:rotate-90 transition-transform duration-200" />
            New Chat
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pb-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-surface-200/50 border border-border text-sm text-gray-300 placeholder-gray-600 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-nexus-600/50 transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
          {isLoadingChats ? (
            <div className="space-y-1 px-1">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-8 rounded-lg shimmer" />
              ))}
            </div>
          ) : (
            Object.entries(groupTitles).map(([key, title]) => {
              const filtered = filterGroup(chatGroups[key]);
              return filtered?.length > 0 ? (
                <ChatGroup
                  key={key}
                  title={title}
                  chats={filtered}
                  activeChatId={activeChatId}
                  onOpen={handleOpenChat}
                  onDelete={handleDelete}
                  onRename={renameChat}
                  onPin={togglePin}
                  onShare={handleShare}
                />
              ) : null;
            })
          )}

          {Object.values(chatGroups).every(g => !g?.length) && !isLoadingChats && !searchQuery && (
            <div className="text-center py-8 text-gray-600">
              <MessageSquare size={24} className="mx-auto mb-2 opacity-40" />
              <p className="text-xs">No chats yet. Start a conversation!</p>
            </div>
          )}
        </div>

        {/* Plan badge */}
        {user && (
          <div className="px-3 py-2 border-t border-border">
            <button
              onClick={() => navigate('/plans')}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors text-left group"
            >
              <CreditCard size={14} className="text-nexus-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-400">Current plan</p>
                <p className="text-sm font-semibold text-white capitalize">{user.plan || 'Free'}</p>
              </div>
              {user.plan === 'free' && (
                <span className="text-xs bg-nexus-600/20 text-nexus-300 border border-nexus-600/30 px-2 py-0.5 rounded-full shrink-0">
                  Upgrade
                </span>
              )}
            </button>
          </div>
        )}

        {/* Bottom actions */}
        <div className="px-3 pb-4 border-t border-border pt-2 space-y-0.5">
          <button
            onClick={toggleTheme}
            className="btn-ghost w-full flex items-center gap-2 text-sm py-2"
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>

          <button
            onClick={handleDeleteAll}
            className="btn-ghost w-full flex items-center gap-2 text-sm py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <Trash2 size={15} /> Clear History
          </button>

          {/* User info */}
          {user && (
            <div className="flex items-center gap-2 px-3 py-2 mt-1 rounded-xl hover:bg-white/5 cursor-pointer transition-colors" onClick={handleLogout}>
              <div className="w-7 h-7 rounded-full bg-nexus-gradient flex items-center justify-center shrink-0 text-xs font-bold text-white">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  user.name?.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              <LogOut size={13} className="text-gray-500 shrink-0" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}