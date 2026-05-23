import React from 'react';
import { X, CalendarX2 } from 'lucide-react';

interface CancelScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export default function CancelScheduleModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  loading 
}: CancelScheduleModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center animate-in fade-in duration-200">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
        onClick={loading ? undefined : onClose}
      />
      
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 mx-4">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center border border-red-100">
              <CalendarX2 className="text-red-500" size={24} />
            </div>
            <button 
              onClick={onClose}
              disabled={loading}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          <h2 className="text-xl font-black text-slate-900 mb-2">
            Cancel Scheduled Post?
          </h2>
          <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">
            Are you sure you want to cancel this scheduled social media post? This action cannot be undone.
          </p>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-slate-600 bg-slate-50 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Keep Schedule
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-xl font-bold text-sm text-white bg-red-500 hover:bg-red-600 shadow-sm shadow-red-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Cancel Post'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
