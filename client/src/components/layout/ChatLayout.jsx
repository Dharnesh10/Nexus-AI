import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Sidebar from './Sidebar';
import ChatWindow from '../chat/ChatWindow';
import useChatStore from '../../context/chatStore';
import { Menu } from 'lucide-react';

export default function ChatLayout() {
  const { chatId } = useParams();
  const { sidebarOpen, toggleSidebar, openChat } = useChatStore();

  useEffect(() => {
    if (chatId) openChat(chatId);
  }, [chatId]);

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar />

      {/* Main content - shifts right when sidebar open on desktop */}
      <main
        className="flex-1 flex flex-col min-w-0 transition-all duration-300"
        style={{ marginLeft: sidebarOpen ? 'var(--sidebar-width)' : '0' }}
      >
        {/* Mobile hamburger */}
        <button
          onClick={toggleSidebar}
          className="absolute top-4 left-4 z-20 p-2 rounded-xl bg-surface-50 border border-border text-gray-400 hover:text-white transition-colors lg:hidden"
          style={{ display: sidebarOpen ? 'none' : undefined }}
        >
          <Menu size={18} />
        </button>

        {/* Desktop hamburger (when sidebar closed) */}
        {!sidebarOpen && (
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex absolute top-4 left-4 z-20 p-2 rounded-xl bg-surface-50 border border-border text-gray-400 hover:text-white transition-colors items-center justify-center"
          >
            <Menu size={18} />
          </button>
        )}

        <ChatWindow />
      </main>
    </div>
  );
}