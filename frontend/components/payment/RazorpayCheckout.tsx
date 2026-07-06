'use client';

import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface Props {
  onClose: () => void;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string };
  theme: { color: string };
  handler: (response: RazorpayResponse) => void;
  modal: { ondismiss: () => void };
}

interface RazorpayInstance {
  open: () => void;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface OrderResponse {
  success: boolean;
  order: { orderId: string; amount: number; currency: string };
  keyId: string;
  user: { name: string; email: string };
}

export default function RazorpayCheckout({ onClose }: Props) {
  const { user } = useAuth();

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const createOrderMutation = useMutation({
    mutationFn: () => api.post<OrderResponse>('/payment/create-order'),
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: (data: RazorpayResponse) => api.post<{ success: boolean; token: string }>('/payment/verify', data),
  });

  const handlePayment = async () => {
    if (createOrderMutation.isPending || verifyPaymentMutation.isPending) return;

    try {
      // Step 1: Create order with mutation
      const orderData = await createOrderMutation.mutateAsync();

      // Step 2: Open Razorpay checkout
      const options: RazorpayOptions = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'AI Chat Premium',
        description: 'Unlock AI Chat Summarization & Premium Features',
        order_id: orderData.order.orderId,
        prefill: {
          name: orderData.user.name,
          email: orderData.user.email,
        },
        theme: { color: '#7c3aed' },
        handler: async (response: RazorpayResponse) => {
          try {
            // Step 3: Verify payment with mutation
            await verifyPaymentMutation.mutateAsync({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          } catch (err) {
            console.error('Payment verification failed:', err);
          }
        },
        modal: {
          ondismiss: () => {},
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Failed to initiate payment:', err);
    }
  };

  const isLoading = createOrderMutation.isPending || verifyPaymentMutation.isPending;
  
  const status = verifyPaymentMutation.isPending
    ? 'verifying'
    : verifyPaymentMutation.isSuccess
    ? 'success'
    : createOrderMutation.isError || verifyPaymentMutation.isError
    ? 'error'
    : createOrderMutation.isPending
    ? 'creating'
    : 'idle';

  const errorMsg =
    (verifyPaymentMutation.error as any)?.message ||
    (createOrderMutation.error as any)?.message ||
    'Failed to complete payment';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              style={{ background: 'var(--gradient-premium)' }}>👑</div>
            <div>
              <h2 className="font-bold text-xl text-gradient-premium">Upgrade to Premium</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>One-time payment • Lifetime access</p>
            </div>
          </div>
          <button
            id="payment-modal-close"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110"
            style={{ background: 'var(--bg-glass)', color: 'var(--text-secondary)' }}>
            ✕
          </button>
        </div>

        {/* Price */}
        <div className="text-center py-4 mb-6 rounded-2xl"
          style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.1), rgba(236,72,153,0.1))', border: '1px solid rgba(124,58,237,0.3)' }}>
          <div className="text-4xl font-black mb-1 text-gradient-premium">₹99</div>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>One-time • No subscription</div>
        </div>

        {/* Features */}
        <div className="space-y-3 mb-6">
          {[
            { icon: '✨', label: 'AI Chat Summarization', desc: 'Instantly summarize long conversations' },
            { icon: '🤖', label: 'AI Suggest Reply', desc: 'Gemini-powered smart reply suggestions' },
            { icon: '⚡', label: 'Real-Time Premium Badge', desc: 'Show off your premium status' },
            { icon: '🔒', label: 'Priority Support', desc: 'Get help whenever you need it' },
          ].map((f) => (
            <div key={f.label} className="flex items-start gap-3 p-3 rounded-xl"
              style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)' }}>
              <span className="text-lg shrink-0 mt-0.5">{f.icon}</span>
              <div>
                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{f.label}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.desc}</div>
              </div>
              <span className="ml-auto text-green-400 text-sm">✓</span>
            </div>
          ))}
        </div>

        {/* Status messages */}
        {status === 'verifying' && (
          <div className="flex items-center gap-2 p-3 rounded-xl mb-4 animate-fade-in"
            style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.3)' }}>
            <div className="w-4 h-4 rounded-full border border-t-transparent animate-spin"
              style={{ borderColor: 'var(--accent-purple-light)', borderTopColor: 'transparent' }} />
            <span className="text-sm" style={{ color: 'var(--accent-purple-light)' }}>Verifying payment...</span>
          </div>
        )}
        {status === 'success' && (
          <div className="flex items-center gap-2 p-3 rounded-xl mb-4 animate-fade-in"
            style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
            <span>✅</span>
            <span className="text-sm text-green-400">Payment successful! Premium unlocking via WebSocket...</span>
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-center gap-2 p-3 rounded-xl mb-4 animate-fade-in"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <span>❌</span>
            <span className="text-sm text-red-400">{errorMsg}</span>
          </div>
        )}

        {/* User info */}
        {user && (
          <p className="text-xs text-center mb-4" style={{ color: 'var(--text-muted)' }}>
            Paying as <span style={{ color: 'var(--text-secondary)' }}>{user.email}</span>
          </p>
        )}

        {/* Pay button */}
        <button
          id="pay-now-btn"
          onClick={handlePayment}
          disabled={isLoading || status === 'verifying' || status === 'success'}
          className="w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: 'var(--gradient-premium)', boxShadow: '0 4px 20px rgba(245,158,11,0.4)' }}>
          {isLoading && status === 'creating' ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin border-white" />
              Creating order...
            </span>
          ) : status === 'success' ? '🎉 Premium Activated!' : '⚡ Pay ₹99 — Unlock Premium'}
        </button>

        <p className="text-xs text-center mt-3" style={{ color: 'var(--text-muted)' }}>
          Secured by{' '}
          <span style={{ color: 'var(--text-secondary)' }}>Razorpay</span> • 256-bit SSL encryption
        </p>
      </div>
    </div>
  );
}
