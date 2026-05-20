'use client';

import React from 'react';
import { X, Trash2, AlertTriangle, Loader2 } from 'lucide-react';

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  loading?: boolean;
}

export default function DeleteModal({ isOpen, onClose, onConfirm, title, itemName, loading }: DeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-full bg-red-100 animate-ping opacity-20" />
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 size={32} className="text-red-600" />
              </div>
            </div>
          </div>
          
          <div className="text-center space-y-3">
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{title}</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed">
              Are you sure you want to delete <span className="text-slate-900 font-bold">"{itemName}"</span>? 
              This action is permanent and cannot be reversed.
            </p>
          </div>

          <div className="mt-8 flex gap-3">
             <button
              onClick={onClose}
              disabled={loading}
              className="w-full h-10 bg-gray-100 text-slate-400 font-bold text-sm rounded-xl border border-gray-100 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="w-full h-10 bg-red-600 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-xl shadow-red-200 hover:bg-red-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>Delete</span>
                </>
              )}
            </button>
           
          </div>
        </div>
        
        {/* Warning Badge */}
        <div className="bg-amber-50 px-8 py-3 flex items-center gap-3 border-t border-amber-100/50">
          <AlertTriangle size={14} className="text-amber-600 shrink-0" />
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Critical Action: Database will be updated immediately</span>
        </div>
      </div>
    </div>
  );
}
