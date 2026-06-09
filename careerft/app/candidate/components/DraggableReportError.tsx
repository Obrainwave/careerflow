'use client';

import React, { useState } from 'react';
import { DraggableModal } from './DraggableModal';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { candidateApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface DraggableReportErrorProps {
  isOpen: boolean;
  onClose: () => void;
  assessmentId: number;
  currentQuestionId?: number;
  questionNumber?: number;
}

export function DraggableReportError({ isOpen, onClose, assessmentId, currentQuestionId, questionNumber }: DraggableReportErrorProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return toast.error('Please enter a message');

    setLoading(true);
    try {
      await candidateApi.submitAssessmentError({
        assessment_id: assessmentId,
        question_id: currentQuestionId,
        message: message.trim()
      });
      toast.success('Error report submitted successfully');
      setMessage('');
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit error report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DraggableModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Report Error" 
      icon={<AlertTriangle size={16} className="text-red-500" />}
      width="w-80"
      defaultPosition={{ x: window.innerWidth / 2 - 160, y: window.innerHeight / 2 - 150 }}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-500">
          Did you find an error in the question, or are you experiencing technical difficulties? Let us know.
        </p>
        
        {currentQuestionId && (
          <div className="bg-slate-50 text-slate-600 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-100 inline-block">
            Attaching Question: {questionNumber || currentQuestionId}
          </div>
        )}

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe the issue in detail..."
          className="w-full p-3 h-32 rounded-xl border border-slate-200 text-sm focus:border-blue-500 outline-none resize-none"
        />

        <div className="flex justify-end gap-2">
          <button 
            type="button" 
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={loading || !message.trim()}
            className="px-4 py-2 text-sm font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Submit Report
          </button>
        </div>
      </form>
    </DraggableModal>
  );
}
