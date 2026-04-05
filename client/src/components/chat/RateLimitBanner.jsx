import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Zap, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { userAPI } from '../../api/api';

export default function RateLimitBanner({ plan }) {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const [rateStatus, setRateStatus] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const { data } = await userAPI.getRateStatus();
        setRateStatus(data.data);
      } catch {}
    };
    fetchStatus();
  }, []);

  useEffect(() => {
    if (!rateStatus?.blockedUntil) return;

    const update = () => {
      const now = new Date();
      const until = new Date(rateStatus.blockedUntil);
      const diff = until - now;
      if (diff <= 0) { setTimeLeft(''); return; }

      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [rateStatus]);

  if (dismissed || !rateStatus?.blockedUntil) return null;

  const blockedTime = new Date(rateStatus.blockedUntil).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit'
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 mt-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-center gap-3"
    >
      <Clock size={16} className="text-amber-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-amber-300 font-medium">
          Message limit reached
        </p>
        <p className="text-xs text-amber-400/70 mt-0.5">
          You can chat again at <strong>{blockedTime}</strong>
          {timeLeft && <span className="ml-1">({timeLeft} remaining)</span>}
          {plan === 'free' && ' — Upgrade for more messages'}
        </p>
      </div>
      {plan === 'free' && (
        <button
          onClick={() => navigate('/plans')}
          className="flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors shrink-0"
        >
          <Zap size={12} /> Upgrade
        </button>
      )}
      <button
        onClick={() => setDismissed(true)}
        className="p-1 rounded-lg hover:bg-white/5 text-amber-500 transition-colors shrink-0"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}