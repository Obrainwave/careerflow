'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { chatApi } from '@/lib/api';

interface ChatUnreadBadgeProps {
  /** The href the icon should link to (e.g. /candidate or /company/messages) */
  messagesHref: string;
  /** Optional CSS colour class applied to the icon; defaults to current text colour */
  className?: string;
}

/**
 * Polls /messages/unread-count every 30 seconds and renders a chat icon
 * with a live badge showing the number of unread messages.
 * Uses the same pattern as NotificationDropdown.
 */
export default function ChatUnreadBadge({ messagesHref, className = '' }: ChatUnreadBadgeProps) {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchCount = useCallback(async () => {
    try {
      const res = await chatApi.getUnreadCount();
      setUnreadCount(res?.count ?? 0);
    } catch {
      // Silently ignore — user may not be logged in yet
    }
  }, []);

  // Initial fetch + 30-second polling interval
  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, 30_000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  return (
    <Link
      href={messagesHref}
      id="chat-unread-badge"
      title="Messages"
      className={`relative p-2.5 rounded-xl transition-all flex items-center justify-center hover:bg-slate-50 text-slate-400 hover:text-blue-600 ${className}`}
    >
      <MessageSquare size={20} />

      {unreadCount > 0 && (
        <span
          className="absolute top-1 right-1 min-w-[18px] h-[18px] flex items-center justify-center
                     bg-red-500 text-white text-[10px] font-black rounded-full px-1
                     border-2 border-white animate-pulse leading-none"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
