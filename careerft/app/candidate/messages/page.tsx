'use client';

import React, { useState, useEffect, useRef } from 'react';
import { chatApi, authApi } from '@/lib/api';
import { getEchoInstance } from '@/lib/echo';
import { 
  Search, 
  Send, 
  Trash2, 
  Briefcase, 
  Circle, 
  MessageSquare, 
  Loader2, 
  User, 
  ArrowLeft,
  Building2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';

export default function CandidateMessagesPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeThread, setActiveThread] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<any>(null);

  const myId = currentUser?.id;
  const partnerId = activeThread?.other_user?.id;
  const jobId = activeThread?.job_posting_id;

  const channelName = myId && partnerId && jobId
    ? `chat.${jobId}.${Math.min(myId, partnerId)}.${Math.max(myId, partnerId)}`
    : null;

  // 1. Fetch authenticated user & conversations list on mount
  useEffect(() => {
    authApi.me().then(user => {
      if (user) setCurrentUser(user);
    });

    fetchConversations(true);
  }, []);

  // 2. Short-polling fallback for conversations list (every 10 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchConversations(false);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const fetchConversations = async (showLoading = false) => {
    if (showLoading) setLoadingThreads(true);
    try {
      const threads = await chatApi.getConversations();
      const sorted = (threads || []).sort((a: any, b: any) => {
        return new Date(b.latest_message.created_at).getTime() - new Date(a.latest_message.created_at).getTime();
      });
      setConversations(sorted);
    } catch (err) {
      console.error('Failed to load conversations list', err);
    } finally {
      if (showLoading) setLoadingThreads(false);
    }
  };

  // 3. Fetch Message History & Mark as Read when active thread changes
  useEffect(() => {
    if (!activeThread) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        const history = await chatApi.getMessages(activeThread.job_posting_id, activeThread.other_user.id);
        setMessages(history || []);
        
        // Zero-out unread count in UI instantly
        setConversations(prev => prev.map(t => {
          if (t.job_posting_id === activeThread.job_posting_id && t.other_user.id === activeThread.other_user.id) {
            return { ...t, unread_count: 0 };
          }
          return t;
        }));
      } catch (err) {
        toast.error('Failed to load conversation history');
      } finally {
        setLoadingMessages(false);
      }
    };

    fetchMessages();
  }, [activeThread]);

  // 4. Real-time Laravel Echo presence & listeners for active thread
  useEffect(() => {
    if (!channelName || !myId || !partnerId) return;

    const echo = getEchoInstance();
    if (!echo) return;

    const channel = echo.join(channelName);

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

    channel.listen('.MessageSent', (data: any) => {
      if (Number(data.message.sender_id) === Number(myId)) return;

      setMessages(prev => {
        if (prev.some(m => m.id === data.message.id)) return prev;
        return [...prev, data.message];
      });

      setConversations(prev => {
        return prev.map(t => {
          if (t.job_posting_id === jobId && t.other_user.id === partnerId) {
            return {
              ...t,
              latest_message: {
                id: data.message.id,
                message: data.message.message,
                created_at: data.message.created_at,
                sender_id: data.message.sender_id,
                is_read: true
              }
            };
          }
          return t;
        }).sort((a, b) => new Date(b.latest_message.created_at).getTime() - new Date(a.latest_message.created_at).getTime());
      });
    });

    channel.listen('.MessageDeleted', (data: any) => {
      setMessages(prev => prev.filter(m => Number(m.id) !== Number(data.messageId)));
      fetchConversations(false);
    });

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
  }, [channelName, myId, partnerId, jobId]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle sending message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !myId || !partnerId || !jobId) return;

    const messageText = newMessage;
    setNewMessage('');
    handleStopTyping();

    const tempId = -Date.now();
    const tempMsg = {
      id: tempId,
      sender_id: myId,
      receiver_id: partnerId,
      job_posting_id: jobId,
      message: messageText,
      is_read: false,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMsg]);

    setConversations(prev => {
      return prev.map(t => {
        if (t.job_posting_id === jobId && t.other_user.id === partnerId) {
          return {
            ...t,
            latest_message: {
              id: tempId,
              message: messageText,
              created_at: tempMsg.created_at,
              sender_id: myId,
              is_read: false
            }
          };
        }
        return t;
      }).sort((a, b) => new Date(b.latest_message.created_at).getTime() - new Date(a.latest_message.created_at).getTime());
    });

    try {
      const sentMsg = await chatApi.sendMessage({
        receiver_id: partnerId,
        job_posting_id: jobId,
        message: messageText
      });

      setMessages(prev => prev.map(m => m.id === tempId ? sentMsg : m));
      setConversations(prev => prev.map(t => {
        if (t.job_posting_id === jobId && t.other_user.id === partnerId) {
          return {
            ...t,
            latest_message: {
              id: sentMsg.id,
              message: sentMsg.message,
              created_at: sentMsg.created_at,
              sender_id: sentMsg.sender_id,
              is_read: false
            }
          };
        }
        return t;
      }));
    } catch (err) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m.id !== tempId));
      fetchConversations(false);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!channelName) return;
    const echo = getEchoInstance();
    if (!echo) return;

    echo.join(channelName).whisper('typing', { userId: myId, isTyping: true });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 2000);
  };

  const handleStopTyping = () => {
    if (!channelName) return;
    const echo = getEchoInstance();
    if (!echo) return;
    echo.join(channelName).whisper('typing', { userId: myId, isTyping: false });
  };

  const handleDeleteMessage = async (msgId: number) => {
    if (msgId < 0) return; // Ignore optimistic messages
    try {
      await chatApi.deleteMessage(msgId);
      setMessages(prev => prev.filter(m => m.id !== msgId));
      toast.success('Message deleted');
      fetchConversations(false);
    } catch (err) {
      toast.error('Failed to delete message');
    }
  };

  const filteredConversations = conversations.filter(thread => {
    const query = searchQuery.toLowerCase();
    const companyName = thread.company_name?.toLowerCase() || '';
    const jobTitle = thread.job_title?.toLowerCase() || '';
    const partnerName = thread.other_user?.name?.toLowerCase() || '';
    return companyName.includes(query) || jobTitle.includes(query) || partnerName.includes(query);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
          Messages & Conversations
        </h1>
        <p className="mt-1 font-medium text-sm text-slate-500">
          Communicate in real time with employers and recruiters.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden h-[calc(100vh-230px)] min-h-[550px] flex">
        {/* Left Panel: Conversations Sidebar */}
        <div className={`w-full md:w-80 lg:w-96 border-r border-slate-100 flex flex-col shrink-0 ${activeThread ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-slate-50">
            {loadingThreads ? (
              <div className="p-8 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <Loader2 className="animate-spin" size={24} />
                <span className="text-xs font-bold">Loading conversations...</span>
              </div>
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((thread) => {
                const isSelected = activeThread?.job_posting_id === thread.job_posting_id && activeThread?.other_user?.id === thread.other_user?.id;
                const latestMsg = thread.latest_message;
                const isMyMessage = Number(latestMsg?.sender_id) === Number(myId);

                return (
                  <div
                    key={`${thread.job_posting_id}_${thread.other_user?.id}`}
                    onClick={() => setActiveThread(thread)}
                    className={`p-4 cursor-pointer transition-all flex items-start gap-3 hover:bg-slate-50 relative ${isSelected ? 'bg-secondary/5 border-l-4 border-secondary' : ''}`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 flex items-center justify-center font-black text-slate-700 text-base">
                        {thread.company_logo ? (
                          <img src={getImageUrl(thread.company_logo)} alt={thread.company_name} className="w-full h-full object-cover" />
                        ) : thread.other_user?.avatar ? (
                          <img src={getImageUrl(thread.other_user.avatar)} alt={thread.other_user.name} className="w-full h-full object-cover" />
                        ) : (
                          (thread.company_name || thread.other_user?.name || 'C').charAt(0).toUpperCase()
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="font-bold text-xs text-slate-900 truncate">
                          {thread.company_name}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-medium shrink-0">
                          {latestMsg ? new Date(latestMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>

                      <p className="text-[11px] font-semibold text-secondary truncate mb-1">
                        {thread.job_title}
                      </p>

                      <p className="text-xs text-slate-500 truncate font-medium">
                        {isMyMessage && <span className="font-bold text-slate-700">You: </span>}
                        {latestMsg?.message || 'Started a conversation'}
                      </p>
                    </div>

                    {thread.unread_count > 0 && !isSelected && (
                      <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center shadow-xs">
                        {thread.unread_count}
                      </span>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <MessageSquare className="mx-auto opacity-40" size={32} />
                <p className="text-xs font-bold">No conversations found</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Active Chat Thread */}
        <div className={`flex-1 flex flex-col bg-slate-50/50 ${!activeThread ? 'hidden md:flex' : 'flex'}`}>
          {activeThread ? (
            <>
              {/* Active Header */}
              <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <button onClick={() => setActiveThread(null)} className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                    <ArrowLeft size={18} />
                  </button>
                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 flex items-center justify-center font-black text-slate-700">
                    {activeThread.company_logo ? (
                      <img src={getImageUrl(activeThread.company_logo)} alt={activeThread.company_name} className="w-full h-full object-cover" />
                    ) : (
                      activeThread.company_name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <span>{activeThread.company_name}</span>
                      <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        <Circle size={6} className={partnerOnline ? "fill-emerald-500 text-emerald-500 animate-pulse" : "fill-slate-400 text-slate-400"} />
                        {partnerOnline ? 'Online' : 'Offline'}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 font-semibold">{activeThread.job_title}</p>
                  </div>
                </div>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {loadingMessages ? (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    <Loader2 className="animate-spin" size={24} />
                  </div>
                ) : messages.length > 0 ? (
                  messages.map((msg) => {
                    const isMe = Number(msg.sender_id) === Number(myId);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}>
                        <div className={`max-w-[80%] p-3.5 rounded-2xl text-xs font-medium leading-relaxed relative ${isMe ? 'bg-secondary text-white rounded-tr-xs' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-xs shadow-xs'}`}>
                          <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                          <div className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${isMe ? 'text-white/70' : 'text-slate-400'}`}>
                            <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isMe && (
                              <button onClick={() => handleDeleteMessage(msg.id)} className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 hover:text-red-300">
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                    <MessageSquare className="opacity-30" size={40} />
                    <p className="text-xs font-bold">Send a message to start conversing with {activeThread.company_name}</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Typing indicator */}
              {isTyping && (
                <div className="px-4 py-1 text-[11px] text-slate-400 italic flex items-center gap-1">
                  <span>{activeThread.company_name} is typing...</span>
                </div>
              )}

              {/* Message Input Footer */}
              <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={handleTyping}
                  className="flex-1 px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="p-2.5 rounded-xl bg-secondary text-white disabled:opacity-40 hover:opacity-90 transition-all shadow-sm"
                >
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3 p-8">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
                <Building2 size={32} />
              </div>
              <h3 className="text-base font-bold text-slate-700">Select a conversation</h3>
              <p className="text-xs text-slate-400 max-w-xs text-center font-medium">
                Choose a conversation thread from the left panel to read and reply to employer messages.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
