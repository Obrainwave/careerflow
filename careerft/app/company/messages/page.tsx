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
  Mail,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function EmployerMessagesPage() {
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
      // Sort threads by latest message timestamp descending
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

    // Track online/offline status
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
      if (Number(data.message.sender_id) === Number(myId)) return;

      // Append message
      setMessages(prev => {
        if (prev.some(m => m.id === data.message.id)) return prev;
        return [...prev, data.message];
      });

      // Update conversations sidebar item in real-time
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

    // Listen for real-time soft deleted messages
    channel.listen('.MessageDeleted', (data: any) => {
      setMessages(prev => prev.filter(m => Number(m.id) !== Number(data.messageId)));
      fetchConversations(false);
    });

    // Listen for client whispered typing indicator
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

  // 5. Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // 6. Handle sending message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !myId || !partnerId || !jobId) return;

    const messageText = newMessage;
    setNewMessage('');

    // Emit stop typing whisper
    handleStopTyping();

    // Optimistic Local Append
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

    // Update sidebar in real-time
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

      // Replace optimistic message
      setMessages(prev => prev.map(m => m.id === tempId ? sentMsg : m));

      // Refresh sidebar item details from response
      setConversations(prev => prev.map(t => {
        if (t.job_posting_id === jobId && t.other_user.id === partnerId) {
          return {
            ...t,
            latest_message: {
              id: sentMsg.id,
              message: sentMsg.message,
              created_at: sentMsg.created_at,
              sender_id: myId,
              is_read: sentMsg.is_read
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

  // 7. Whisper typing state to Channel
  const handleTypingInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!channelName) return;
    const echo = getEchoInstance();
    if (!echo) return;

    echo.join(channelName).whisper('typing', {
      userId: myId,
      isTyping: true
    });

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

  // 8. Delete message handler
  const handleDeleteMessage = async (msgId: number) => {
    if (msgId < 0) return;

    setMessages(prev => prev.filter(m => m.id !== msgId));

    try {
      await chatApi.deleteMessage(msgId);
      toast.success('Message deleted');
      
      // Update conversations sidebar if we deleted the latest message
      if (messages[messages.length - 1]?.id === msgId) {
        fetchConversations(false);
      }
    } catch (err) {
      toast.error('Failed to delete message');
      // Revert
      if (activeThread) {
        const history = await chatApi.getMessages(activeThread.job_posting_id, activeThread.other_user.id);
        setMessages(history || []);
      }
    }
  };

  // Filter conversations based on search
  const filteredThreads = conversations.filter(t => {
    const candidateName = t.other_user?.name?.toLowerCase() || '';
    const jobTitle = t.job_title?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return candidateName.includes(q) || jobTitle.includes(q);
  });

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row glass-card rounded-3xl overflow-hidden border-soft shadow-premium animate-in fade-in duration-500">
      
      {/* Left Panel: Conversation List */}
      <div 
        className={`w-full md:w-80 lg:w-96 border-r border-slate-100/80 flex flex-col bg-white/70 h-full shrink-0 ${
          activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 md:p-6 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black tracking-tight flex items-center gap-2" style={{ color: 'var(--primary)' }}>
              Messages
              <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[var(--accent)] animate-pulse" />
            </h2>
            {conversations.some(t => t.unread_count > 0) && (
              <span className="text-[10px] font-black uppercase tracking-wider bg-red-50 text-red-500 px-2 py-0.5 rounded-full border border-red-100">
                New Alerts
              </span>
            )}
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50/60 border border-slate-100 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-slate-700 placeholder-slate-400"
            />
          </div>
        </div>

        {/* Threads Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
          {loadingThreads ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="animate-spin text-blue-600" size={24} />
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Loading inbox...</p>
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-300">
              <MessageSquare size={36} className="stroke-[1.5] mb-2" />
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">No Chats Found</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
                {searchQuery ? 'Try adjusting your search query.' : 'Conversations with applied candidates will show here.'}
              </p>
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = activeThread && 
                activeThread.job_posting_id === thread.job_posting_id && 
                activeThread.other_user.id === thread.other_user.id;
              
              const initials = thread.other_user?.name?.charAt(0) || 'C';
              const latestMsg = thread.latest_message?.message || '';

              return (
                <button
                  key={`${thread.job_posting_id}_${thread.other_user?.id}`}
                  onClick={() => setActiveThread(thread)}
                  className={`w-full text-left p-3.5 rounded-2xl flex items-start gap-3 transition-all relative overflow-hidden group ${
                    isSelected 
                      ? 'bg-blue-600 shadow-md text-white' 
                      : 'hover:bg-slate-50/70 border border-transparent hover:border-slate-100 bg-white/40'
                  }`}
                >
                  {/* Left border active indicator */}
                  {isSelected && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-white rounded-r-full" />
                  )}

                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black uppercase shadow-inner ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {initials}
                    </div>
                    {thread.unread_count > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[8px] font-black text-white ring-2 ring-white">
                        {thread.unread_count}
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <h4 className={`text-xs font-bold truncate pr-2 ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                        {thread.other_user?.name}
                      </h4>
                      <span className={`text-[9px] font-semibold shrink-0 uppercase tracking-wide ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                        {thread.latest_message ? new Date(thread.latest_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    <div className={`flex items-center gap-1 text-[9px] font-black uppercase tracking-wider mb-1 ${isSelected ? 'text-blue-150' : 'text-slate-400'}`}>
                      <Briefcase size={9} />
                      <span className="truncate max-w-[140px]">{thread.job_title}</span>
                    </div>

                    <p className={`text-[11px] leading-relaxed truncate font-medium ${isSelected ? 'text-blue-50' : 'text-slate-500'}`}>
                      {thread.latest_message?.sender_id === myId ? 'You: ' : ''}
                      {latestMsg}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Panel: Conversation Details & Active Workspace */}
      <div 
        className={`flex-1 flex flex-col h-full bg-slate-50/50 ${
          !activeThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        {activeThread ? (
          <>
            {/* Active Thread Header */}
            <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between shadow-sm shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button 
                  onClick={() => setActiveThread(null)}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-colors md:hidden shrink-0"
                >
                  <ArrowLeft size={16} />
                </button>

                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-black shadow-inner">
                    {activeThread.other_user?.name?.charAt(0)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white shadow-sm border border-slate-50">
                    <Circle 
                      size={8} 
                      className={partnerOnline ? 'fill-emerald-500 text-emerald-500' : 'fill-slate-300 text-slate-300'} 
                    />
                  </span>
                </div>
                
                <div className="min-w-0">
                  <h3 className="font-black text-slate-900 text-sm leading-tight flex items-center gap-1.5 truncate">
                    {activeThread.other_user?.name}
                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                      partnerOnline 
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                        : 'bg-slate-150 text-slate-400 border border-slate-200'
                    }`}>
                      {partnerOnline ? 'Online' : 'Offline'}
                    </span>
                  </h3>
                  
                  {/* Linked Job and Email Info */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    <span className="flex items-center gap-0.5">
                      <Briefcase size={9} />
                      Job: {activeThread.job_title}
                    </span>
                    <span className="hidden sm:inline">•</span>
                    <span className="flex items-center gap-0.5 lowercase tracking-normal font-semibold text-slate-400 truncate">
                      <Mail size={9} />
                      {activeThread.other_user?.email}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons (Professional touch) */}
              <div className="flex items-center gap-2">
                <a
                  href={`/company/jobs/${activeThread.job_posting_id}/applications`}
                  className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm border border-slate-150/60 hover:scale-105 active:scale-95"
                >
                  <Sparkles size={12} className="text-amber-500 animate-pulse" />
                  Hiring Drawer
                  <ExternalLink size={10} />
                </a>
              </div>
            </div>

            {/* Active Workspace Messages Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {loadingMessages ? (
                <div className="h-full flex items-center justify-center flex-col gap-2">
                  <Loader2 className="animate-spin text-blue-600" size={24} />
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading history...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-300 space-y-2">
                  <MessageSquare size={48} className="stroke-[1.5]" />
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400">No Messages Yet</p>
                  <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                    Type a message below to start the conversation about the <span className="font-bold text-slate-500">{activeThread.job_title}</span> job posting.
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
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'} group animate-in fade-in duration-200`}
                    >
                      <div className={`flex flex-col max-w-[75%] ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5">
                          {/* Message Bubble */}
                          <div className={`p-3.5 rounded-2xl text-xs font-semibold leading-relaxed shadow-sm ${
                            isMine 
                              ? 'bg-blue-600 text-white rounded-tr-none' 
                              : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                          }`}>
                            {msg.message}
                          </div>

                          {/* Hover soft delete option */}
                          {isMine && msg.id > 0 && (
                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 text-slate-300 hover:text-red-650 rounded-lg transition-all duration-150 shrink-0"
                              title="Delete message"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                        
                        {/* Timestamp & status */}
                        <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest px-1 flex items-center gap-1">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isMine && (
                            <span className="text-slate-300">
                              • {msg.is_read ? 'Read' : 'Sent'}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Typing indicator bubble */}
              {isTyping && (
                <div className="flex justify-start animate-pulse">
                  <div className="flex flex-col items-start max-w-[75%]">
                    <div className="bg-white text-slate-400 border border-slate-100 p-3 rounded-2xl rounded-tl-none text-xs flex items-center gap-2 shadow-sm font-semibold italic">
                      <div className="flex gap-1">
                        <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="h-1.5 w-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span>{activeThread.other_user?.name} is typing...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Message input bar */}
            <form 
              onSubmit={handleSendMessage}
              className="p-4 bg-white border-t border-slate-100 flex gap-2 items-center shrink-0"
            >
              <input
                type="text"
                value={newMessage}
                onChange={handleTypingInput}
                placeholder={`Message ${activeThread.other_user?.name}...`}
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:bg-slate-100 disabled:text-slate-300 transition-colors shadow-sm active:scale-95 transition-transform shrink-0"
              >
                <Send size={16} />
              </button>
            </form>
          </>
        ) : (
          /* Empty placeholder workspace when no thread is selected */
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/20">
            <div className="w-16 h-16 rounded-[1.25rem] bg-blue-50 flex items-center justify-center text-blue-600 mb-6 shadow-sm border border-blue-100 animate-bounce duration-[2000ms]">
              <MessageSquare size={28} className="stroke-[1.75]" />
            </div>
            
            <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">
              CareerFlow Inbox
            </h3>
            
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider max-w-sm leading-relaxed mb-6">
              Connect with applied candidates, coordinate interview schedules, and share offers directly in real-time.
            </p>

            <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm max-w-sm text-left">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-1.5 flex items-center gap-1">
                <Sparkles size={11} className="text-amber-500 animate-pulse" />
                Hiring Manager Tips
              </h4>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                Choose a candidate thread from the sidebar to view complete communication histories, check candidate online presence, and respond immediately.
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
