'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { getSocket, disconnectSocket } from '@/lib/socket';
import { api } from '@/lib/api';
import { Socket } from 'socket.io-client';
import AISuggestReply from '@/components/ai/AISuggestReply';
import AISummarize from '@/components/ai/AISummarize';
import RazorpayCheckout from '@/components/payment/RazorpayCheckout';

export interface Message {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  timestamp: string | Date;
  room: string;
}

interface OnlineUser {
  socketId: string;
  userId: string;
  name: string;
  avatar: string;
}

interface TypingUser {
  userId: string;
  name: string;
  isTyping: boolean;
}

const ROOM = 'general';

export default function ChatPage() {
  const { user, token, logout, upgradeToPremium, isLoading } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [notification, setNotification] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotification = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 4000);
  }, []);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      window.location.href = '/';
    }
  }, [user, isLoading]);

  // Socket setup
  useEffect(() => {
    if (!token || !user) return;

    const socket = getSocket(token);
    socketRef.current = socket;

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('chat:history', (history: Message[]) => {
      setMessages(history);
    });

    socket.on('chat:message', (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on('room:users', (users: OnlineUser[]) => {
      setOnlineUsers(users);
    });

    socket.on('chat:typing', (data: TypingUser) => {
      if (data.userId === user.userId) return;
      setTypingUsers((prev) => {
        if (data.isTyping) {
          return prev.includes(data.name) ? prev : [...prev, data.name];
        }
        return prev.filter((n) => n !== data.name);
      });
    });

    socket.on('user:joined', (data: { name: string }) => {
      showNotification(`👋 ${data.name} joined the chat`);
    });

    socket.on('user:left', (data: { name: string }) => {
      showNotification(`${data.name} left the chat`);
    });

    socket.on('payment:success', (data: { token: string; message: string }) => {
      upgradeToPremium(data.token);
      showNotification(data.message || '🎉 Premium unlocked!');
      setShowUpgradeModal(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('chat:history');
      socket.off('chat:message');
      socket.off('room:users');
      socket.off('chat:typing');
      socket.off('user:joined');
      socket.off('user:left');
      socket.off('payment:success');
    };
  }, [token, user, upgradeToPremium, showNotification]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(() => {
    const content = inputText.trim();
    if (!content || !socketRef.current) return;
    socketRef.current.emit('chat:message', { content, room: ROOM });
    setInputText('');
    setSuggestion('');
    // Stop typing indicator
    socketRef.current.emit('chat:typing', { isTyping: false });
  }, [inputText]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    if (!socketRef.current) return;
    socketRef.current.emit('chat:typing', { isTyping: true });
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socketRef.current?.emit('chat:typing', { isTyping: false });
    }, 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleUseSuggestion = (text: string) => {
    setInputText(text);
    setSuggestion('');
  };

  const summarizeMutation = useMutation({
    mutationFn: () => api.post<{ success: boolean; summary: string }>('/chat/summarize', { room: ROOM }),
    onSuccess: (res) => {
      setSummaryText(res.summary);
      setShowSummaryModal(true);
    },
    onError: (err: any) => {
      if (err?.message?.includes('Premium')) {
        setShowUpgradeModal(true);
      }
    },
  });

  const handleSummarize = () => {
    if (!user?.isPremium) {
      setShowUpgradeModal(true);
      return;
    }
    summarizeMutation.mutate();
  };

  const handleLogout = () => {
    disconnectSocket();
    logout();
    window.location.href = '/';
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent-purple)', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* ── Sidebar ── */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 p-4 gap-4 border-r" style={{ borderColor: 'var(--border-glass)' }}>
        {/* Logo */}
        <div className="flex items-center gap-2 px-1 pt-1">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base font-bold"
            style={{ background: 'var(--gradient-primary)' }}>⚡</div>
          <span className="font-bold text-gradient">AI Chat</span>
        </div>

        {/* User profile */}
        <div className="glass-card p-4 flex flex-col items-center gap-2" style={{ borderRadius: 'var(--radius-lg)' }}>
          {user.avatar ? (
            <Image src={user.avatar} alt={user.name} width={52} height={52} className="rounded-full border-2"
              style={{ borderColor: 'var(--accent-purple)' }} />
          ) : (
            <div className="w-13 h-13 rounded-full flex items-center justify-center text-xl font-bold"
              style={{ background: 'var(--gradient-primary)' }}>{user.name[0]}</div>
          )}
          <div className="text-center">
            <div className="font-semibold text-sm">{user.name}</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{user.email}</div>
          </div>
          {user.isPremium ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ background: 'linear-gradient(135deg,rgba(245,158,11,.2),rgba(236,72,153,.2))', border: '1px solid rgba(245,158,11,0.4)', color: '#f59e0b' }}>
              👑 Premium
            </span>
          ) : (
            <button id="upgrade-btn-sidebar" onClick={() => setShowUpgradeModal(true)}
              className="w-full py-2 rounded-full text-xs font-bold transition-all hover:scale-105"
              style={{ background: 'var(--gradient-premium)', color: 'white' }}>
              ⚡ Upgrade to Premium
            </button>
          )}
        </div>

        {/* Online users */}
        <div className="flex-1 overflow-y-auto">
          <div className="text-xs font-semibold mb-2 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
            ONLINE — {onlineUsers.length}
          </div>
          <div className="space-y-1">
            {onlineUsers.map((u) => (
              <div key={u.socketId} className="flex items-center gap-2 p-2 rounded-lg"
                style={{ background: u.userId === user.userId ? 'var(--bg-glass)' : 'transparent' }}>
                {u.avatar ? (
                  <Image src={u.avatar} alt={u.name} width={28} height={28} className="rounded-full" />
                ) : (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: 'var(--gradient-primary)' }}>{u.name[0]}</div>
                )}
                <span className="text-sm truncate" style={{ color: u.userId === user.userId ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {u.name}{u.userId === user.userId ? ' (you)' : ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* AI tools */}
        <div className="space-y-2" style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '12px' }}>
          <AISuggestReply room={ROOM} messages={messages} onSuggestion={setSuggestion} />
          <button id="summarize-btn" onClick={handleSummarize}
            disabled={summarizeMutation.isPending}
            className="w-full flex items-center gap-2 p-2 rounded-lg text-sm font-medium transition-all hover:scale-[1.01] disabled:opacity-50"
            style={{ background: user.isPremium ? 'var(--gradient-premium)' : 'var(--bg-glass)', color: user.isPremium ? 'white' : 'var(--text-secondary)', border: user.isPremium ? 'none' : '1px solid var(--border-glass)' }}>
            {summarizeMutation.isPending ? (
              <div className="w-4 h-4 rounded-full border border-t-transparent animate-spin inline-block mr-1"
                style={{ borderColor: 'white', borderTopColor: 'transparent' }} />
            ) : (
              user.isPremium ? '✨' : '🔒'
            )}
            {summarizeMutation.isPending ? 'Summarizing...' : 'Summarize Chat'}
            {!user.isPremium && !summarizeMutation.isPending && <span className="ml-auto text-xs opacity-60">Premium</span>}
          </button>
        </div>

        {/* Logout */}
        <button id="logout-btn" onClick={handleLogout}
          className="flex items-center gap-2 p-2 rounded-lg text-sm transition-all hover:bg-red-500/10"
          style={{ color: 'var(--text-muted)' }}>
          🚪 Sign Out
        </button>
      </aside>

      {/* ── Main Chat ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b shrink-0"
          style={{ borderColor: 'var(--border-glass)', background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base font-bold md:hidden"
              style={{ background: 'var(--gradient-primary)' }}>⚡</div>
            <div>
              <div className="font-bold"># general</div>
              <div className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></span>
                {isConnected ? `${onlineUsers.length} online` : 'Connecting...'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!user.isPremium && (
              <button id="upgrade-btn-header" onClick={() => setShowUpgradeModal(true)}
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all hover:scale-105"
                style={{ background: 'var(--gradient-premium)', color: 'white' }}>
                👑 Get Premium
              </button>
            )}
            {user.avatar && (
              <Image src={user.avatar} alt={user.name} width={32} height={32} className="rounded-full" />
            )}
          </div>
        </header>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 opacity-50">
              <span className="text-4xl">💬</span>
              <p style={{ color: 'var(--text-muted)' }}>Be the first to say something!</p>
            </div>
          )}
          {messages.map((msg, idx) => {
            const isOwn = msg.userId === user.userId;
            const showAvatar = idx === 0 || messages[idx - 1].userId !== msg.userId;
            return (
              <div key={msg.id} className={`flex items-end gap-2 animate-fade-in ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                {!isOwn && showAvatar && (
                  <div className="shrink-0">
                    {msg.userAvatar ? (
                      <Image src={msg.userAvatar} alt={msg.userName} width={28} height={28} className="rounded-full" />
                    ) : (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{ background: 'var(--gradient-primary)' }}>{msg.userName[0]}</div>
                    )}
                  </div>
                )}
                {!isOwn && !showAvatar && <div className="w-7 shrink-0" />}
                <div className={`flex flex-col gap-0.5 max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
                  {showAvatar && !isOwn && (
                    <span className="text-xs font-semibold px-1" style={{ color: 'var(--accent-purple-light)' }}>{msg.userName}</span>
                  )}
                  <div className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words"
                    style={{
                      background: isOwn ? 'var(--gradient-primary)' : 'var(--bg-card)',
                      border: isOwn ? 'none' : '1px solid var(--border-glass)',
                      color: isOwn ? 'white' : 'var(--text-primary)',
                      borderBottomRightRadius: isOwn ? '4px' : undefined,
                      borderBottomLeftRadius: !isOwn ? '4px' : undefined,
                    }}>
                    {msg.content}
                  </div>
                  <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}
          {/* Typing indicator */}
          {typingUsers.length > 0 && (
            <div className="flex items-center gap-2 animate-fade-in">
              <div className="typing-dots px-4 py-2 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)' }}>
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
              </span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* AI Suggestion bar */}
        {suggestion && (
          <div className="px-4 py-2 flex items-center gap-3 animate-fade-in"
            style={{ borderTop: '1px solid var(--border-glass)', background: 'rgba(124,58,237,0.05)' }}>
            <span className="text-xs font-semibold" style={{ color: 'var(--accent-purple-light)' }}>✨ AI Suggestion:</span>
            <span className="text-sm flex-1 truncate" style={{ color: 'var(--text-secondary)' }}>{suggestion}</span>
            <button onClick={() => handleUseSuggestion(suggestion)}
              className="px-3 py-1 rounded-full text-xs font-semibold transition-all hover:scale-105"
              style={{ background: 'var(--gradient-primary)', color: 'white' }}>Use it</button>
            <button onClick={() => setSuggestion('')}
              className="text-xs px-2 py-1 rounded-full"
              style={{ color: 'var(--text-muted)', background: 'var(--bg-glass)' }}>✕</button>
          </div>
        )}

        {/* Input area */}
        <div className="px-4 py-3 shrink-0" style={{ borderTop: '1px solid var(--border-glass)' }}>
          <div className="flex items-center gap-2 p-1 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)' }}>
            <input
              id="message-input"
              type="text"
              value={inputText}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Enter to send)"
              className="flex-1 bg-transparent px-4 py-2.5 text-sm outline-none"
              style={{ color: 'var(--text-primary)' }}
              maxLength={2000}
              autoComplete="off"
            />
            {/* Mobile AI buttons */}
            <div className="flex md:hidden items-center gap-1">
              <AISuggestReply room={ROOM} messages={messages} onSuggestion={setSuggestion} compact />
            </div>
            <button
              id="send-btn"
              onClick={sendMessage}
              disabled={!inputText.trim() || !isConnected}
              className="px-4 py-2 rounded-xl font-semibold text-sm transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'var(--gradient-primary)', color: 'white' }}>
              Send
            </button>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {showSummaryModal && (
        <AISummarize summary={summaryText} onClose={() => setShowSummaryModal(false)} />
      )}
      {showUpgradeModal && (
        <RazorpayCheckout onClose={() => setShowUpgradeModal(false)} />
      )}

      {/* ── Toast notification ── */}
      {notification && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-slide-up px-5 py-3 rounded-full text-sm font-medium shadow-xl"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-glass)', color: 'var(--text-primary)', backdropFilter: 'blur(20px)' }}>
          {notification}
        </div>
      )}
    </div>
  );
}
