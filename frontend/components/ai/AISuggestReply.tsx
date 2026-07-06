'use client';

import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Message } from '@/app/chat/page';

interface Props {
  room: string;
  messages: Message[];
  onSuggestion: (text: string) => void;
  compact?: boolean;
}

export default function AISuggestReply({ room, messages, onSuggestion, compact }: Props) {
  const mutation = useMutation({
    mutationFn: () =>
      api.post<{ success: boolean; suggestion: string }>('/chat/suggest-reply', { room }),
    onSuccess: (res) => {
      if (res.suggestion) onSuggestion(res.suggestion);
    },
    onError: (err) => {
      console.error('Suggest reply error:', err);
    },
  });

  const handleSuggest = () => {
    mutation.mutate();
  };

  const isLoading = mutation.isPending;

  if (compact) {
    return (
      <button
        id="suggest-reply-compact-btn"
        onClick={handleSuggest}
        disabled={isLoading || messages.length === 0}
        className="p-2 rounded-xl transition-all hover:scale-105 disabled:opacity-40"
        title="AI Suggest Reply"
        style={{ background: 'var(--bg-glass)', border: '1px solid var(--border-glass)' }}
      >
        {isLoading ? (
          <div className="w-4 h-4 rounded-full border border-t-transparent animate-spin"
            style={{ borderColor: 'var(--accent-purple-light)', borderTopColor: 'transparent' }} />
        ) : (
          <span className="text-sm">✨</span>
        )}
      </button>
    );
  }

  return (
    <button
      id="suggest-reply-btn"
      onClick={handleSuggest}
      disabled={isLoading || messages.length === 0}
      className="w-full flex items-center gap-2 p-2 rounded-lg text-sm font-medium transition-all hover:scale-[1.01] disabled:opacity-50"
      style={{ background: 'var(--bg-glass)', color: 'var(--text-secondary)', border: '1px solid var(--border-glass)' }}
    >
      {isLoading ? (
        <div className="w-4 h-4 rounded-full border border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent-purple-light)', borderTopColor: 'transparent' }} />
      ) : (
        <span>✨</span>
      )}
      {isLoading ? 'Thinking...' : 'Suggest Reply'}
    </button>
  );
}
