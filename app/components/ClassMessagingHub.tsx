'use client';

import React, { useState, useEffect } from 'react';
import { Send, Megaphone, HelpCircle, MessageSquare, Loader2, Pin, Trash2 } from 'lucide-react';

interface Message {
  id: string;
  content: string;
  message_type: 'announcement' | 'question' | 'answer';
  is_pinned: boolean;
  created_at: string;
  sender: {
    full_name: string;
    email: string;
  };
  parent_id?: string;
}

interface ClassMessagingHubProps {
  classId: string;
  isTeacher: boolean;
}

export function ClassMessagingHub({ classId, isTeacher }: ClassMessagingHubProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [sending, setSending] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'announcement' | 'question'>('all');

  useEffect(() => {
    fetchMessages();
  }, [classId, activeFilter]);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const typeParam = activeFilter !== 'all' ? `&type=${activeFilter}` : '';
      const res = await fetch(`/api/messaging?classId=${classId}${typeParam}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;

    setSending(true);
    try {
      const type = isTeacher && activeFilter === 'announcement' ? 'announcement' : 'question';
      const res = await fetch('/api/messaging', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId,
          content: newContent,
          messageType: isTeacher ? 'announcement' : 'question'
        }),
      });

      if (res.ok) {
        setNewContent('');
        fetchMessages();
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Messaging Header & Filters */}
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <FilterButton 
            active={activeFilter === 'all'} 
            onClick={() => setActiveFilter('all')} 
            label="All Activity" 
            icon={<MessageSquare size={16} />}
          />
          <FilterButton 
            active={activeFilter === 'announcement'} 
            onClick={() => setActiveFilter('announcement')} 
            label="Announcements" 
            icon={<Megaphone size={16} />}
          />
          <FilterButton 
            active={activeFilter === 'question'} 
            onClick={() => setActiveFilter('question')} 
            label="Q&A" 
            icon={<HelpCircle size={16} />}
          />
        </div>
      </div>

      {/* Input Area */}
      <div className="card-premium" style={{ padding: '1.25rem' }}>
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <div style={{ position: 'relative', flex: 1 }}>
            <textarea
              placeholder={isTeacher ? "Post a class announcement..." : "Ask a question to the class..."}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              style={{
                width: '100%', minHeight: '80px', padding: '0.75rem',
                background: 'var(--color-surface-strong)', border: '1px solid var(--color-hairline)',
                borderRadius: 'var(--rounded-lg)', color: 'var(--color-ink)',
                fontSize: '0.875rem', outline: 'none', resize: 'none'
              }}
            />
          </div>
          <button 
            type="submit" 
            disabled={sending || !newContent.trim()}
            className="btn-primary" 
            style={{ alignSelf: 'flex-end', height: '40px', width: '40px', padding: 0, justifyContent: 'center' }}
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>

      {/* Messages List */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-muted" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 card-premium" style={{ borderStyle: 'dashed' }}>
            <p className="text-muted text-sm">No messages yet in this category.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageItem key={msg.id} message={msg} isTeacher={isTeacher} />
          ))
        )}
      </div>
    </div>
  );
}

function MessageItem({ message, isTeacher }: { message: Message; isTeacher: boolean }) {
  const isAnnouncement = message.message_type === 'announcement';

  return (
    <div className="card-premium" style={{ 
      padding: '1.25rem',
      borderLeft: isAnnouncement ? '4px solid #a855f7' : '1px solid var(--color-hairline)',
      position: 'relative'
    }}>
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            background: isAnnouncement ? 'rgba(168, 85, 247, 0.1)' : 'var(--color-surface-strong)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.75rem', fontWeight: 700, color: isAnnouncement ? '#a855f7' : 'var(--color-muted)'
          }}>
            {message.sender.full_name?.[0] || message.sender.email[0].toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                {message.sender.full_name || message.sender.email.split('@')[0]}
              </span>
              {isAnnouncement && (
                <span style={{ 
                  fontSize: '0.625rem', background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7',
                  padding: '1px 6px', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase'
                }}>
                  Teacher
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-muted)' }}>
              {new Date(message.created_at).toLocaleString()}
            </span>
          </div>
        </div>
        
        <div className="flex gap-2">
          {message.is_pinned && <Pin size={14} className="text-[#a855f7]" />}
          {isTeacher && <Trash2 size={14} className="text-muted cursor-pointer hover:text-red-500 transition-colors" />}
        </div>
      </div>

      <div style={{ 
        fontSize: '0.9375rem', color: 'var(--color-body)', lineHeight: 1.6,
        whiteSpace: 'pre-wrap'
      }}>
        {message.content}
      </div>

      {!isAnnouncement && (
        <div className="mt-4 pt-3 border-t border-[var(--color-hairline-soft)]">
          <button style={{ 
            fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'none', border: 'none', cursor: 'pointer'
          }}>
            <MessageSquare size={14} />
            Reply to Question
          </button>
        </div>
      )}
    </div>
  );
}

function FilterButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        padding: '0.5rem 1rem', borderRadius: 'var(--rounded-pill)',
        fontSize: '0.75rem', fontWeight: 600,
        background: active ? 'var(--color-ink)' : 'var(--color-surface-strong)',
        color: active ? 'white' : 'var(--color-muted)',
        border: '1px solid var(--color-hairline)',
        transition: 'all 0.2s ease',
        cursor: 'pointer'
      }}
    >
      {icon}
      {label}
    </button>
  );
}
