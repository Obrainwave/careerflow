'use client';

import React, { useState, useEffect, useRef } from 'react';
import { chatApi } from '@/lib/api';
import { getEchoInstance } from '@/lib/echo';
import {
  X,
  Send,
  Trash2,
  Briefcase,
  Circle,
  MessageSquare,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  jobId: number;
  jobTitle: string;
  partnerId: number;
  partnerName: string;
  currentUser: {
    id: number;
    name: string;
    role: string;
    user?: { id: number };
    data?: { id: number };
  };
}

export default function ChatDrawer({
  isOpen,
  onClose,
  jobId,
  jobTitle,
  partnerId,
  partnerName,
  currentUser
}: ChatDrawerProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<any>(null);

  const myId = Number(currentUser?.id || currentUser?.user?.id || currentUser?.data?.id);
  const partnerIdNum = Number(partnerId);
  const jobIdNum = Number(jobId);

  const channelName = isOpen && myId && partnerIdNum && jobIdNum
    ? `chat.${jobIdNum}.${Math.min(myId, partnerIdNum)}.${Math.max(myId, partnerIdNum)}`
    : null;

  // 1. Fetch Message History & Mark as Read
  useEffect(() => {
    if (!isOpen || !jobIdNum || !partnerIdNum) return;

    const fetchHistory = async () => {
      setLoading(true);
      try {
        const history = await chatApi.getMessages(jobIdNum, partnerIdNum);
        setMessages(history || []);
      } catch (err) {
        toast.error('Failed to load message history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [isOpen, jobId, partnerId]);

  // 2. Real-time Presence & Listening via Laravel Reverb
  useEffect(() => {
    if (!isOpen || !channelName || !myId || !partnerId) return;

    const echo = getEchoInstance();
    if (!echo) return;

    // Join Presence Channel
    const channel = echo.join(channelName);

    // Monitor Online/Offline Status
    channel.here((users: any[]) => {
      const isOnline = users.some((u: any) => Number(u.id) === Number(partnerId));
      setPartnerOnline(isOnline);
    });

    channel.joining((user: any) => {
      if (Number(user.id) === Number(partnerId)) {
        setPartnerOnline(true);
      }
    });

    channel.leaving((user: any) => {
      if (Number(user.id) === Number(partnerId)) {
        setPartnerOnline(false);
      }
    });

    // Listen for incoming messages
    channel.listen('.MessageSent', (data: any) => {
      // Ignore broadcast events of messages sent by ourselves
      if (Number(data.message.sender_id) === Number(myId)) return;

      setMessages((prev) => {
        if (prev.some((m) => m.id === data.message.id)) return prev;
        return [...prev, data.message];
      });
    });

    // Listen for real-time soft deleted messages
    channel.listen('.MessageDeleted', (data: any) => {
      setMessages(prev => prev.filter(m => Number(m.id) !== Number(data.messageId)));
    });

    // Listen for client-whispered typing indicator
    channel.listenForWhisper('typing', (e: any) => {
      if (Number(e.userId) === Number(partnerId)) {
        setIsTyping(e.isTyping);
      }
    });

    return () => {
      echo.leave(channelName);
      setPartnerOnline(false);
      setIsTyping(false);
    };
  }, [isOpen, channelName, myId, partnerId]);

  // 3. Scroll to Bottom when messages or typing states change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // 4. Send Message Handler
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    if (!myId || isNaN(myId)) {
      toast.error('Unable to identify current user');
      return;
    }
    if (!partnerIdNum || isNaN(partnerIdNum)) {
      toast.error('Unable to identify recipient');
      return;
    }
    if (!jobIdNum || isNaN(jobIdNum)) {
      toast.error('Unable to identify job posting reference');
      return;
    }

    const messageText = newMessage;
    setNewMessage('');

    // Emit "typing: false" whisper instantly
    handleStopTyping();

    // Optimistic Local Append
    const tempId = -Date.now();
    const tempMsg = {
      id: tempId,
      sender_id: myId,
      receiver_id: partnerIdNum,
      job_posting_id: jobIdNum,
      message: messageText,
      is_read: false,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      const sentMsg = await chatApi.sendMessage({
        receiver_id: partnerIdNum,
        job_posting_id: jobIdNum,
        message: messageText
      });

      // Replace optimistic message with actual DB message
      setMessages(prev => prev.map(m => m.id === tempId ? sentMsg : m));
    } catch (err: any) {
      toast.error(err?.message || err?.error || 'Failed to send message');
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  };

  // 5. User Typing Indicators (Whisper Events)
  const handleTypingInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!channelName) return;
    const echo = getEchoInstance();
    if (!echo) return;

    const channel = echo.join(channelName);

    // Whisper "typing: true" to channel
    channel.whisper('typing', {
      userId: myId,
      isTyping: true
    });

    // Debounce resetting typing state after 2 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 2000);
  };

  const handleStopTyping = () => {
    if (!channelName) return;
    const echo = getEchoInstance();
    if (!echo) return;

    echo.join(channelName).whisper('typing', {
      userId: myId,
      isTyping: false
    });
  };

  // 6. Soft Delete Message Handler
  const handleDeleteMessage = async (msgId: number) => {
    if (msgId < 0) return; // Ignore optimistic temp IDs

    // Optimistic Update
    setMessages(prev => prev.filter(m => m.id !== msgId));

    try {
      await chatApi.deleteMessage(msgId);
      toast.success('Message deleted');
    } catch (err) {
      toast.error('Failed to delete message');
      // Revert if API failed
      const history = await chatApi.getMessages(jobIdNum, partnerIdNum);
      setMessages(history || []);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      onPointerDown={e => e.stopPropagation()} // Stop DnD interference
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-out Panel */}
      <div className="relative w-full max-w-lg bg-slate-50 border-l border-slate-100 flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-300">

        {/* Header */}
        <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-black">
                {partnerName.charAt(0)}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white">
                <Circle
                  size={10}
                  className={partnerOnline ? 'fill-emerald-500 text-emerald-500' : 'fill-slate-300 text-slate-300'}
                />
              </span>
            </div>

            <div>
              <h3 className="font-black text-slate-900 text-sm leading-tight flex items-center gap-1.5">
                {partnerName}
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${partnerOnline
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
                  }`}>
                  {partnerOnline ? 'Online' : 'Offline'}
                </span>
              </h3>

              {/* Linked Job Context */}
              <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <Briefcase size={10} />
                <span>Job: {jobTitle}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="h-full flex items-center justify-center flex-col gap-2">
              <Loader2 className="animate-spin text-blue-600" size={24} />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading history...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-300 space-y-2">
              <MessageSquare size={48} className="stroke-[1.5]" />
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                {(!partnerIdNum || isNaN(partnerIdNum)) ? 'Messaging Unavailable' : 'No Messages Yet'}
              </p>
              <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                {(!partnerIdNum || isNaN(partnerIdNum))
                  ? `message is not allowed on this job.`
                  : <>Start the conversation about the <span className="font-bold text-slate-500">{jobTitle}</span> posting!</>
                }
              </p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMine = Number(msg.sender_id) === Number(myId);
              const messageKey = msg.id < 0
                ? `temp-${msg.id}-${index}`
                : `msg-${msg.id}-${index}`;
              return (
                <div
                  key={messageKey}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'} group`}
                >
                  <div className={`flex flex-col max-w-[80%] ${isMine ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1">
                      {/* Message Bubble */}
                      <div className={`p-3.5 rounded-2xl text-xs font-semibold leading-relaxed shadow-sm ${isMine
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                        }`}>
                        {msg.message}
                      </div>

                      {/* Hover Soft Delete Option */}
                      {isMine && msg.id > 0 && (
                        <button
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 text-slate-300 hover:text-red-600 rounded-lg transition-all duration-150"
                          title="Delete message"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>

                    {/* Timestamp & Read Receipt */}
                    <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest px-1">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {isMine && (
                        <span className="ml-1 text-slate-300">
                          • {msg.is_read ? 'Read' : 'Sent'}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex flex-col items-start max-w-[80%]">
                <div className="bg-white text-slate-400 border border-slate-100 p-3 rounded-2xl rounded-tl-none text-xs flex items-center gap-2 shadow-sm font-semibold italic">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span>{partnerName} is typing...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        {(!partnerIdNum || isNaN(partnerIdNum)) ? (
          <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
            <p className="text-xs font-semibold text-slate-500">
              Direct messaging is unavailable for this job.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSendMessage}
            className="p-4 bg-white border-t border-slate-100 flex gap-2 items-center"
          >
            <input
              type="text"
              value={newMessage}
              onChange={handleTypingInput}
              placeholder={`Message ${partnerName}...`}
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:bg-slate-100 disabled:text-slate-300 transition-colors shadow-sm active:scale-95 transition-transform"
            >
              <Send size={16} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
