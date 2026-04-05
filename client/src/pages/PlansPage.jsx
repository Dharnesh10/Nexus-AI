import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Zap, Crown, Rocket, ArrowLeft, Loader2, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { planAPI, paymentAPI, userAPI } from '../api/api';
import useAuthStore from '../context/authStore';

const PLAN_ICONS = { free: '⚡', go: <Zap size={20} />, plus: <Star size={20} />, pro: <Crown size={20} /> };
const PLAN_COLORS = {
  free: 'border-border',
  go: 'border-blue-500/40',
  plus: 'border-nexus-500/60',
  pro: 'border-amber-500/60'
};
const PLAN_HIGHLIGHTS = {
  free: 'bg-surface-50',
  go: 'bg-blue-600/5',
  plus: 'bg-nexus-600/10',
  pro: 'bg-amber-500/5'
};

function PlanCard({ plan, billing, isCurrent, onUpgrade, loading }) {
  const isPopular = plan.id === 'plus';
  const isFree = plan.id === 'free';

  const price = billing === 'yearly'
    ? Math.round(plan.priceYearly / 12)
    : plan.priceMonthly;

  const totalPrice = billing === 'yearly' ? plan.priceYearly : plan.priceMonthly;
  const savings = plan.priceMonthly > 0
    ? Math.round(100 - (plan.priceYearly / (plan.priceMonthly * 12)) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative flex flex-col rounded-2xl border-2 p-6 transition-all duration-200 ${
        PLAN_COLORS[plan.id]
      } ${PLAN_HIGHLIGHTS[plan.id]} ${isPopular ? 'scale-105 shadow-xl shadow-nexus-600/20' : ''}`}
    >
      {isPopular && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-nexus-gradient text-white text-xs font-bold px-4 py-1 rounded-full shadow-lg">
          MOST POPULAR
        </div>
      )}
      {isCurrent && (
        <div className="absolute -top-3.5 right-4 bg-green-500/20 border border-green-500/40 text-green-400 text-xs font-medium px-3 py-1 rounded-full">
          Current Plan
        </div>
      )}

      {/* Plan name & icon */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
          plan.id === 'free' ? 'bg-gray-600' :
          plan.id === 'go' ? 'bg-blue-600' :
          plan.id === 'plus' ? 'bg-nexus-600' : 'bg-amber-600'
        }`}>
          {typeof PLAN_ICONS[plan.id] === 'string'
            ? <span className="text-xl">{PLAN_ICONS[plan.id]}</span>
            : PLAN_ICONS[plan.id]
          }
        </div>
        <div>
          <h3 className="font-display font-bold text-white text-lg">{plan.name}</h3>
          <p className="text-xs text-gray-500">
            {plan.id === 'free' ? 'Get started' :
             plan.id === 'go' ? 'Expanded access' :
             plan.id === 'plus' ? 'Full experience' : 'Maximum power'}
          </p>
        </div>
      </div>

      {/* Price */}
      <div className="mb-5">
        {isFree ? (
          <div className="text-3xl font-display font-bold text-white">Free</div>
        ) : (
          <>
            <div className="flex items-end gap-1">
              <span className="text-gray-400 text-sm">₹</span>
              <span className="text-3xl font-display font-bold text-white">{price.toLocaleString()}</span>
              <span className="text-gray-500 text-sm mb-1">/mo</span>
            </div>
            {billing === 'yearly' && savings > 0 && (
              <p className="text-green-400 text-xs mt-0.5">Save {savings}% (₹{totalPrice.toLocaleString()}/yr)</p>
            )}
          </>
        )}
      </div>

      {/* Features */}
      <ul className="space-y-2.5 flex-1 mb-6">
        {plan.features.map((feat, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
            <Check size={14} className="text-green-400 shrink-0 mt-0.5" />
            {feat}
          </li>
        ))}
      </ul>

      {/* CTA Button */}
      {isCurrent ? (
        <div className="w-full py-3 text-center rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-medium">
          ✓ Active Plan
        </div>
      ) : isFree ? (
        <div className="w-full py-3 text-center rounded-xl bg-surface-200 border border-border text-gray-500 text-sm">
          Free Forever
        </div>
      ) : (
        <button
          onClick={() => onUpgrade(plan.id, billing)}
          disabled={loading === plan.id}
          className={`w-full py-3 rounded-xl font-medium text-sm transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 ${
            isPopular
              ? 'bg-nexus-gradient text-white shadow-lg shadow-nexus-600/30 hover:opacity-90'
              : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
          }`}
        >
          {loading === plan.id ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>Upgrade to {plan.name}</>
          )}
        </button>
      )}
    </motion.div>
  );
}

export default function PlansPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuthStore();
  const [plans, setPlans] = useState([]);
  const [billing, setBilling] = useState('monthly');
  const [loading, setLoading] = useState(null);
  const [fetchingPlans, setFetchingPlans] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data } = await planAPI.getPlans();
        setPlans(data.data);
      } catch {
        toast.error('Failed to load plans');
      } finally {
        setFetchingPlans(false);
      }
    };
    fetchPlans();
  }, []);

  const handleUpgrade = async (planId, billingCycle) => {
    if (!user) {
      toast.error('Please sign in to upgrade your plan');
      navigate('/auth');
      return;
    }

    setLoading(planId);
    try {
      // Create Razorpay order
      const { data } = await paymentAPI.createOrder(planId, billingCycle);
      const { orderId, amount, currency, keyId, prefill } = data.data;

      const plan = plans.find(p => p.id === planId);

      const options = {
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount,
        currency,
        name: 'Nexus AI',
        description: `${plan?.name} Plan - ${billingCycle}`,
        order_id: orderId,
        prefill,
        theme: { color: '#6272f3' },
        handler: async (response) => {
          try {
            await paymentAPI.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            await refreshUser();
            toast.success(`🎉 Successfully upgraded to ${plan?.name}!`, { duration: 5000 });
            navigate('/');
          } catch {
            toast.error('Payment verification failed. Contact support.');
          }
        },
        modal: {
          ondismiss: () => setLoading(null)
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to initiate payment');
      setLoading(null);
    }
  };

  // Dev plan activation (development only)
  const activateDevPlan = async () => {
    try {
      await userAPI.activateDevPlan();
      await refreshUser();
      toast.success('🛠️ Developer plan activated! All features unlocked.');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to activate dev plan');
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-surface/80 backdrop-blur-sm border-b border-border px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-display font-bold text-white text-lg">Upgrade your plan</h1>
            <p className="text-gray-500 text-sm">Unlock the full Nexus AI experience</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Billing toggle */}
        <div className="flex justify-center mb-10">
          <div className="flex items-center bg-surface-50 border border-border rounded-xl p-1 gap-1">
            {['monthly', 'yearly'].map((b) => (
              <button
                key={b}
                onClick={() => setBilling(b)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 capitalize flex items-center gap-2 ${
                  billing === b ? 'bg-nexus-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {b}
                {b === 'yearly' && (
                  <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full">
                    Save up to 17%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Plan cards */}
        {fetchingPlans ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-96 rounded-2xl shimmer" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billing={billing}
                isCurrent={user?.plan === plan.id}
                onUpgrade={handleUpgrade}
                loading={loading}
              />
            ))}
          </div>
        )}

        {/* Dev plan section (only in dev mode) */}
        {import.meta.env.DEV && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-10 p-5 bg-green-500/5 border border-green-500/20 rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-green-400 flex items-center gap-2">
                  <Rocket size={18} /> Developer Plan (₹0)
                </h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  Unlock all Pro features for free — available in development mode only.
                  Test everything including payments using <code className="text-green-400">success@razorpay</code>.
                </p>
              </div>
              <button
                onClick={activateDevPlan}
                className="ml-4 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/40 text-green-400 text-sm font-medium rounded-xl transition-colors shrink-0"
              >
                Activate Dev Plan
              </button>
            </div>
          </motion.div>
        )}

        {/* Test payment note */}
        <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl text-sm text-blue-300/70">
          <strong className="text-blue-300">Test Payments:</strong> Use card number{' '}
          <code className="text-blue-200">4111 1111 1111 1111</code>, any future expiry, and CVV{' '}
          <code className="text-blue-200">123</code>. Or use UPI ID{' '}
          <code className="text-blue-200">success@razorpay</code> for instant success.
        </div>

        {/* FAQ */}
        <div className="mt-12">
          <h2 className="font-display font-bold text-white text-xl text-center mb-6">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { q: 'Can I cancel anytime?', a: 'Yes, you can cancel or downgrade at any time. Your plan remains active until the end of the billing period.' },
              { q: 'What happens when I hit the message limit?', a: 'You will see when you can chat again (1 hour window). Upgrade your plan for higher limits.' },
              { q: 'Is my data secure?', a: 'Yes. All data is encrypted at rest and in transit. We never sell your data to third parties.' },
              { q: 'Can I switch between monthly and yearly?', a: 'Yes, you can switch billing cycles. The change takes effect at your next renewal.' },
            ].map((faq, i) => (
              <div key={i} className="glass-card p-5">
                <h4 className="font-semibold text-white mb-2 text-sm">{faq.q}</h4>
                <p className="text-gray-400 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}