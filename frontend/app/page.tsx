'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/chat');
    }
  }, [user, isLoading, router]);

  const handleLogin = () => {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
    window.location.href = `${backendUrl}/auth/google`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent-purple)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Background orbs */}
      <div className="bg-orb w-96 h-96 top-0 left-0" style={{ background: '#7c3aed' }} />
      <div className="bg-orb w-96 h-96 bottom-0 right-0" style={{ background: '#3b82f6' }} />
      <div className="bg-orb w-64 h-64 top-1/2 right-1/4" style={{ background: '#ec4899' }} />

      {/* Hero Card */}
      <div className="animate-slide-up relative z-10 flex flex-col items-center text-center px-6 max-w-2xl mx-auto">
        {/* Logo / Icon */}
        <div className="animate-float mb-8 relative">
          <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-5xl shadow-2xl"
            style={{ background: 'var(--gradient-primary)', boxShadow: '0 20px 60px rgba(124,58,237,0.5)' }}>
            ⚡
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: 'var(--gradient-premium)' }}>
            AI
          </div>
        </div>

        <h1 className="text-5xl font-black mb-4 leading-tight">
          <span className="text-gradient">AI-Powered</span>
          <br />
          <span style={{ color: 'var(--text-primary)' }}>Real-Time Chat</span>
        </h1>

        <p className="text-lg mb-3" style={{ color: 'var(--text-secondary)' }}>
          Chat smarter with{' '}
          <span style={{ color: 'var(--accent-purple-light)' }}>Gemini AI</span> — get reply suggestions,
          summarize conversations, and collaborate in real-time.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap gap-2 justify-center mb-10">
          {['Google OAuth', 'Socket.IO', 'Gemini AI', 'Razorpay'].map((tag) => (
            <span key={tag}
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
              {tag}
            </span>
          ))}
        </div>

        {/* Feature list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 w-full">
          {[
            { icon: '💬', title: 'Real-Time Chat', desc: 'Socket.IO powered, zero delay messages' },
            { icon: '🤖', title: 'Gemini AI', desc: 'Smart reply suggestions & summaries' },
            { icon: '👑', title: 'Premium', desc: 'Unlock advanced AI via Razorpay' },
          ].map((f) => (
            <div key={f.title} className="glass-card p-5 text-left" style={{ borderRadius: 'var(--radius-lg)' }}>
              <div className="text-3xl mb-2">{f.icon}</div>
              <div className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{f.title}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.desc}</div>
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <button
          id="google-login-btn"
          onClick={handleLogin}
          className="relative flex items-center gap-3 px-8 py-4 rounded-full text-base font-bold text-white transition-all duration-300 hover:scale-105 active:scale-95"
          style={{ background: 'var(--gradient-primary)', boxShadow: '0 8px 40px rgba(124,58,237,0.5)' }}
        >
          {/* Google icon */}
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Sign in with Google
        </button>

        <p className="mt-6 text-xs" style={{ color: 'var(--text-muted)' }}>
          Free to use • No credit card required to start
        </p>
      </div>
    </main>
  );
}
