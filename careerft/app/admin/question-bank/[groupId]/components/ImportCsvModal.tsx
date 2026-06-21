import React, { useState } from 'react';
import { X, Upload, Download, Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function ImportCsvModal({ 
  groupId, 
  isOpen, 
  onClose, 
  onSuccess 
}: { 
  groupId: number; 
  isOpen: boolean; 
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleDownloadTemplate = () => {
    const headers = ['type', 'prompt', 'score', 'difficulty', 'options', 'correct_answer', 'explanation'];
    const rows = [
      ['mcq', 'What is 2 + 2?', '1', 'easy', '1|2|3|4', '4', 'Basic math'],
      ['multiselect', 'Select prime numbers', '2', 'medium', '2|3|4|5|6', '2|3|5', 'A prime is divisible only by 1 and itself.'],
      ['true_false', 'The earth is flat.', '1', 'easy', '', 'false', 'The earth is an oblate spheroid.'],
      ['essay', 'Explain Quantum Mechanics.', '5', 'hard', '', '', 'Essay questions are manually graded.']
    ];
    
    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.map(field => `"${field.replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'question_import_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = async () => {
    if (!file) return toast.error('Please select a CSV file to import.');
    
    setIsImporting(true);
    try {
      const formData = new FormData();
      formData.append('group_id', groupId.toString());
      formData.append('csv_file', file);

      const res = await adminApi.importAssessmentQuestions(formData);
      
      toast.success(res.message || 'Import completed.');
      if (res.errors && res.errors.length > 0) {
        console.error("Import errors:", res.errors);
        toast.error(`${res.errors.length} rows failed to import. Check console for details.`, { duration: 5000 });
      }
      
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Import failed.');
    } finally {
      setIsImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
              <Upload size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Import Questions</h2>
              <p className="text-xs text-slate-500">Upload via CSV</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-6 flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 text-center">
            <Upload size={32} className="text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-700 mb-1">Select a CSV file to upload</p>
            <p className="text-xs text-slate-500 mb-4">Max file size: 5MB</p>
            <input 
              type="file" 
              accept=".csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
            />
          </div>

          <div className="bg-blue-50 text-blue-800 p-4 rounded-xl text-sm border border-blue-100">
            <h4 className="font-bold flex items-center gap-2 mb-1">
              Need help formatting?
            </h4>
            <p className="mb-3 text-blue-700">Download our template to see exactly how your CSV should be structured.</p>
            <button 
              onClick={handleDownloadTemplate}
              className="flex items-center gap-2 text-blue-600 font-bold hover:text-blue-800 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-blue-200"
            >
              <Download size={16} /> Download Template
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!file || isImporting}
            className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isImporting ? <><Loader2 size={16} className="animate-spin" /> Importing...</> : 'Start Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
