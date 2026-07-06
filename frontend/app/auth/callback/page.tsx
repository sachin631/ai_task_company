'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, UserInfo } from '@/context/AuthContext';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const name = searchParams.get('name');
    const avatar = searchParams.get('avatar');
    const isPremium = searchParams.get('isPremium') === 'true';
    const userId = searchParams.get('userId');
    const email = searchParams.get('email');

    if (token && name && userId) {
      const userInfo: UserInfo = {
        userId,
        name,
        email: email || '',
        avatar: avatar || '',
        isPremium,
      };
      login(token, userInfo);
      router.replace('/chat');
    } else {
      router.replace('/?error=auth_failed');
    }
  }, [searchParams, login, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: 'var(--bg-primary)' }}>
      <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
        style={{ borderColor: 'var(--accent-purple)', borderTopColor: 'transparent' }} />
      <p style={{ color: 'var(--text-secondary)' }}>Signing you in...</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent-purple)', borderTopColor: 'transparent' }} />
      </div>
    }>
      <AuthCallbackContent />
    </Suspense>
  );
}
