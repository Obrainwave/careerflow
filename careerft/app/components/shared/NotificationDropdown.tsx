'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, CheckCircle2, X } from 'lucide-react';
import { notificationsApi } from '@/lib/api';

interface Notification {
  id: string;
  data: any;
  read_at: string | null;
  created_at: string;
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  // Poll for unread count every 30 seconds
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  // Handle clicking outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Track mobile/desktop to render a mobile-friendly panel
  useEffect(() => {
    const update = () => {
      setIsMobile(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationsApi.getUnreadCount();
      setUnreadCount(res.count || 0);
    } catch (e) {
      // ignore
    }
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.getNotifications();
      // Laravel paginate returns { data: [...] }
      setNotifications(res.data || res || []);
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const toggleDropdown = () => {
    if (!isOpen) {
      fetchNotifications();
    }
    setIsOpen(!isOpen);
  };

  // Lock body scroll when mobile panel open
  useEffect(() => {
    if (isOpen && isMobile) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
    return;
  }, [isOpen, isMobile]);

  const markAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {}
  };

  const markAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
      setUnreadCount(0);
    } catch (e) {}
  };

  const clearNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await notificationsApi.clearNotification(id);
      const notif = notifications.find(n => n.id === id);
      if (notif && !notif.read_at) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (e) {}
  };

  const clearAllNotifications = async () => {
    try {
      await notificationsApi.clearAllNotifications();
      setNotifications([]);
      setUnreadCount(0);
    } catch (e) {}
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={toggleDropdown}
        className="p-2.5 rounded-xl transition-all relative flex items-center justify-center hover:bg-slate-50 text-slate-400 hover:text-blue-600"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
        )}
      </button>

      {isOpen && (
        isMobile ? (
          createPortal(
            <div className="fixed inset-0 z-[99999] bg-white p-4 overflow-auto">
              <div className="flex items-center justify-end mb-4">
              <h3 className="font-bold text-slate-800 text-lg hidden md:block">
                Notifications
                </h3>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark all as read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button 
                    onClick={clearAllNotifications}
                    className="text-sm text-slate-400 hover:text-red-600 transition-colors font-medium"
                  >
                    Clear all
                  </button>
                )}
                <button onClick={() => setIsOpen(false)} className="p-2 text-slate-500 hover:text-blue-600">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="max-h-[70vh] overflow-y-auto px-1 pt-1 custom-scrollbar">
              {loading && notifications.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-sm">Loading...</div>
              ) : notifications.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-sm">No notifications yet.</div>
              ) : (
                <div className="flex flex-col gap-1">
                  {notifications.map(notif => (
                    <div 
                      key={notif.id}
                      onClick={() => !notif.read_at && markAsRead(notif.id)}
                      className={`group p-3 rounded-xl transition-all cursor-pointer flex gap-3 items-start relative ${notif.read_at ? 'opacity-60 hover:bg-slate-50' : 'bg-blue-50/50 hover:bg-blue-50'}`}
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${notif.read_at ? 'bg-slate-300' : 'bg-blue-500'}`} />
                      <div className="flex-1 min-w-0 pr-6">
                        <p className={`text-sm ${notif.read_at ? 'text-slate-600' : 'text-slate-800 font-medium'}`}>
                          {notif.data.message || 'New notification'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">{new Date(notif.created_at).toLocaleString()}</p>
                      </div>
                      <button 
                        onClick={(e) => clearNotification(e, notif.id)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-red-50"
                        title="Clear notification"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              </div>
            </div>,
            document.body
          )
        ) : (
          <div className="absolute -right-40 md:right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-100 py-3 z-50 flex flex-col">
            <div className="flex items-center justify-between px-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Notifications</h3>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark all as read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button 
                    onClick={clearAllNotifications}
                    className="text-xs text-slate-400 hover:text-red-600 transition-colors font-medium"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto px-2 pt-2 custom-scrollbar">
              {loading && notifications.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-sm">Loading...</div>
              ) : notifications.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-sm">No notifications yet.</div>
              ) : (
                <div className="flex flex-col gap-1">
                  {notifications.map(notif => (
                    <div 
                      key={notif.id}
                      onClick={() => !notif.read_at && markAsRead(notif.id)}
                      className={`group p-3 rounded-xl transition-all cursor-pointer flex gap-3 items-start relative ${notif.read_at ? 'opacity-60 hover:bg-slate-50' : 'bg-blue-50/50 hover:bg-blue-50'}`}
                    >
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${notif.read_at ? 'bg-slate-300' : 'bg-blue-500'}`} />
                      <div className="flex-1 min-w-0 pr-6">
                        <p className={`text-sm ${notif.read_at ? 'text-slate-600' : 'text-slate-800 font-medium'}`}>
                          {notif.data.message || 'New notification'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">{new Date(notif.created_at).toLocaleString()}</p>
                      </div>
                      <button 
                        onClick={(e) => clearNotification(e, notif.id)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md hover:bg-red-50"
                        title="Clear notification"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
