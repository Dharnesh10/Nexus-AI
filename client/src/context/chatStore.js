import { create } from 'zustand';
import { chatAPI, messageAPI } from '../api/api';

const useChatStore = create((set, get) => ({
  // Sidebar chat list grouped by date
  chatGroups: {},
  // Currently open chat
  activeChatId: null,
  activeChat: null,
  messages: [],
  isLoadingChats: false,
  isLoadingMessages: false,
  isSending: false,
  sidebarOpen: true,

  // Rate limit state
  rateLimit: null,

  // Fetch all chats (sidebar)
  fetchChats: async () => {
    set({ isLoadingChats: true });
    try {
      const { data } = await chatAPI.getAll();
      set({ chatGroups: data.data, isLoadingChats: false });
    } catch {
      set({ isLoadingChats: false });
    }
  },

  // Open a specific chat
  openChat: async (chatId) => {
    if (get().activeChatId === chatId) return;
    set({ activeChatId: chatId, messages: [], isLoadingMessages: true, activeChat: null });
    try {
      const { data } = await chatAPI.getById(chatId);
      set({
        activeChat: data.data.chat,
        messages: data.data.messages,
        isLoadingMessages: false
      });
    } catch {
      set({ isLoadingMessages: false });
    }
  },

  // Create new chat and open it
  createChat: async (type = 'chat') => {
    const { data } = await chatAPI.create({ type });
    const chat = data.data;
    set(state => ({
      activeChatId: chat._id,
      activeChat: chat,
      messages: [],
      chatGroups: {
        ...state.chatGroups,
        today: [chat, ...(state.chatGroups.today || [])]
      }
    }));
    return chat;
  },

  // Send message
  sendMessage: async (chatId, content, attachments = []) => {
    set({ isSending: true });

    // Optimistically add user message
    const tempId = `temp_${Date.now()}`;
    const optimisticMsg = {
      _id: tempId,
      role: 'user',
      content,
      attachments,
      createdAt: new Date().toISOString(),
      isOptimistic: true
    };
    set(state => ({ messages: [...state.messages, optimisticMsg] }));

    try {
      const { data } = await messageAPI.send(chatId, { content, attachments });
      const { userMessage, assistantMessage, rateInfo } = data.data;

      // Replace optimistic message and add AI response
      set(state => ({
        messages: [
          ...state.messages.filter(m => m._id !== tempId),
          userMessage,
          assistantMessage
        ],
        isSending: false,
        rateLimit: rateInfo
      }));

      // Update chat title if it changed
      get().fetchChats();
      return { userMessage, assistantMessage };
    } catch (error) {
      // Remove optimistic message on error
      set(state => ({
        messages: state.messages.filter(m => m._id !== tempId),
        isSending: false
      }));
      throw error;
    }
  },

  // Generate image
  generateImage: async (chatId, prompt) => {
    set({ isSending: true });
    const tempId = `temp_${Date.now()}`;
    set(state => ({
      messages: [...state.messages, {
        _id: tempId, role: 'user',
        content: `Generate image: ${prompt}`,
        createdAt: new Date().toISOString(), isOptimistic: true
      }]
    }));
    try {
      const { data } = await messageAPI.generateImage(chatId, prompt);
      set(state => ({
        messages: [...state.messages.filter(m => m._id !== tempId), data.data],
        isSending: false
      }));
      get().fetchChats();
    } catch (error) {
      set(state => ({
        messages: state.messages.filter(m => m._id !== tempId),
        isSending: false
      }));
      throw error;
    }
  },

  // Delete chat
  deleteChat: async (chatId) => {
    await chatAPI.delete(chatId);
    if (get().activeChatId === chatId) {
      set({ activeChatId: null, activeChat: null, messages: [] });
    }
    get().fetchChats();
  },

  // Delete all chats
  deleteAllChats: async () => {
    await chatAPI.deleteAll();
    set({ activeChatId: null, activeChat: null, messages: [], chatGroups: {} });
  },

  // Rename chat
  renameChat: async (chatId, title) => {
    await chatAPI.rename(chatId, title);
    get().fetchChats();
    if (get().activeChatId === chatId) {
      set(state => ({ activeChat: { ...state.activeChat, title } }));
    }
  },

  // Toggle pin
  togglePin: async (chatId) => {
    await chatAPI.togglePin(chatId);
    get().fetchChats();
  },

  // Share chat
  shareChat: async (chatId) => {
    const { data } = await chatAPI.share(chatId);
    return data;
  },

  unshareChat: async (chatId) => {
    await chatAPI.unshare(chatId);
  },

  // Toggle sidebar
  toggleSidebar: () => set(state => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),

  // New chat (clear active)
  newChat: () => set({ activeChatId: null, activeChat: null, messages: [] }),
}));

export default useChatStore;