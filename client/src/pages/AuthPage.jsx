import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock, User, ArrowRight, Sparkles, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../context/authStore';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function InputField({ label, type = 'text', value, onChange, icon: Icon, placeholder, required }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <div className="relative">
        {Icon && (
          <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        )}
        <input
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`nexus-input ${Icon ? 'pl-10' : ''} ${isPassword ? 'pr-10' : ''} text-sm`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthPage() {
  const navigate = useNavigate();
  const { register, login, googleLogin, isAuthenticated } = useAuthStore();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const googleBtnRef = useRef(null);

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const update = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated]);

  // Initialize Google Sign-In button
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !window.google) return;

    const initGoogle = () => {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCallback,
        auto_select: false,
      });
      if (googleBtnRef.current) {
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: '100%',
          text: mode === 'login' ? 'signin_with' : 'signup_with',
          shape: 'rectangular',
          logo_alignment: 'left',
        });
      }
    };

    if (window.google?.accounts) {
      initGoogle();
    } else {
      window.addEventListener('load', initGoogle);
    }
  }, [mode]);

  const handleGoogleCallback = async (response) => {
    setLoading(true);
    try {
      await googleLogin(response.credential);
      toast.success('Welcome to Nexus AI!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (mode === 'register') {
      if (form.password !== form.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
      if (form.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await register(form.name, form.email, form.password);
        toast.success('Account created! Welcome to Nexus AI 🚀');
      } else {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      }
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Left panel - branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-surface-100 border-r border-border p-12 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-nexus-600/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-600/5 rounded-full blur-3xl" />
        </div>

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-nexus-gradient flex items-center justify-center shadow-lg shadow-nexus-600/30">
            <Sparkles size={20} className="text-white" />
          </div>
          <span className="font-display font-bold text-xl text-white">Nexus AI</span>
        </div>

        {/* Center content */}
        <div className="relative z-10">
          <h2 className="text-5xl font-display font-bold text-white leading-tight mb-6">
            Think better,<br />
            <span className="gradient-text">create faster.</span>
          </h2>
          <p className="text-gray-400 text-lg mb-10 leading-relaxed">
            Your intelligent AI assistant powered by Gemini. Chat, generate images, analyze files, and more.
          </p>

          {/* Feature list */}
          {[
            '⚡ Lightning-fast AI responses',
            '🎨 Image generation with Gemini',
            '🧠 Persistent memory across chats',
            '🔒 Secure JWT authentication',
            '📱 Works on all devices',
          ].map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 + 0.3 }}
              className="flex items-center gap-3 mb-3 text-gray-300 text-sm"
            >
              <span>{feat}</span>
            </motion.div>
          ))}
        </div>

        <p className="text-gray-600 text-xs relative z-10">© 2025 Nexus AI. All rights reserved.</p>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-nexus-gradient flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="font-display font-bold text-white">Nexus AI</span>
          </div>

          {/* Tabs */}
          <div className="flex bg-surface-50 border border-border rounded-xl p-1 mb-8">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 capitalize ${
                  mode === m
                    ? 'bg-nexus-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <InputField
                    label="Full Name"
                    value={form.name}
                    onChange={update('name')}
                    icon={User}
                    placeholder="John Doe"
                    required
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <InputField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={update('email')}
              icon={Mail}
              placeholder="you@example.com"
              required
            />

            <InputField
              label="Password"
              type="password"
              value={form.password}
              onChange={update('password')}
              icon={Lock}
              placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Your password'}
              required
            />

            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <InputField
                    label="Confirm Password"
                    type="password"
                    value={form.confirmPassword}
                    onChange={update('confirmPassword')}
                    icon={Lock}
                    placeholder="Repeat password"
                    required
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-gray-600">or continue with</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Google Sign-In */}
          <div ref={googleBtnRef} className="w-full flex justify-center" />

          {!GOOGLE_CLIENT_ID && (
            <button
              disabled
              className="w-full flex items-center justify-center gap-2 py-3 bg-surface-50 border border-border rounded-xl text-gray-500 text-sm cursor-not-allowed"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Configure Google Client ID to enable
            </button>
          )}

          {/* Guest hint */}
          <p className="text-center text-xs text-gray-600 mt-5">
            {mode === 'login'
              ? "Don't have an account? Switch to Create Account above."
              : 'Already have an account? Switch to Sign In above.'
            }
            {' '}You can also{' '}
            <Link to="/" className="text-nexus-400 hover:text-nexus-300">
              try without signing in
            </Link>
            {' '}(chats won't be saved).
          </p>
        </motion.div>
      </div>
    </div>
  );
}