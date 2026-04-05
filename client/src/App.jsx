import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './context/authStore';
import ChatLayout from './components/layout/ChatLayout';
import AuthPage from './pages/AuthPage';
import SharedChatPage from './pages/SharedChatPage';
import PlansPage from './pages/PlansPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return <AppLoader />;
  return isAuthenticated ? children : <Navigate to="/auth" replace />;
}

function AppLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-surface">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-nexus-gradient flex items-center justify-center animate-pulse">
          <span className="text-2xl font-display font-bold text-white">N</span>
        </div>
        <div className="flex gap-1.5">
          <div className="typing-dot" />
          <div className="typing-dot" />
          <div className="typing-dot" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { init, user } = useAuthStore();

  useEffect(() => {
    init();
  }, []);

  // Apply saved theme on load
  useEffect(() => {
    const theme = user?.preferences?.theme || localStorage.getItem('nexus_theme') || 'dark';
    document.documentElement.className = theme;
  }, [user?.preferences?.theme]);

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a22',
            color: '#e8e8f0',
            border: '1px solid #2a2a38',
            borderRadius: '12px',
            fontFamily: 'DM Sans, sans-serif'
          },
          success: { iconTheme: { primary: '#6272f3', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          duration: 4000
        }}
      />

      <Routes>
        {/* Auth */}
        <Route path="/auth" element={<AuthPage />} />

        {/* Shared chat (public) */}
        <Route path="/share/:shareId" element={<SharedChatPage />} />

        {/* Plans page */}
        <Route path="/plans" element={<PlansPage />} />

        {/* Main chat (protected) */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatLayout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat/:chatId"
          element={
            <ProtectedRoute>
              <ChatLayout />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}