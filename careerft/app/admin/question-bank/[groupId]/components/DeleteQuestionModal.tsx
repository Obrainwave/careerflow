import React from 'react';

interface DeleteQuestionModalProps {
  deletingQuestion: any;
  setDeletingQuestion: (q: any) => void;
  confirmDelete: () => void;
}

export default function DeleteQuestionModal({ deletingQuestion, setDeletingQuestion, confirmDelete }: DeleteQuestionModalProps) {
  if (!deletingQuestion) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200">
        <h3 className="text-xl font-black text-slate-900 mb-2">Delete Question</h3>
        <p className="text-slate-500 mb-6">Are you sure you want to delete this question? It will be removed from all future assessments using this group.</p>
        <div className="flex justify-end gap-3">
          <button 
            onClick={() => setDeletingQuestion(null)} 
            className="px-5 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={confirmDelete} 
            className="px-5 py-2.5 rounded-xl font-black text-white bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-200 transition-colors"
          >
            Yes, Delete
          </button>
        </div>
      </div>
    </div>
  );
}
