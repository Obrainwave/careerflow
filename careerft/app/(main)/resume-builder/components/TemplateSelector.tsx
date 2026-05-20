'use client';

import React, { useState, useEffect } from 'react';
import { jobBoardApi } from '@/lib/api';
import { Check, Loader2, FileText, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface TemplateSelectorProps {
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function TemplateSelector({ selectedId, onSelect }: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const data = await jobBoardApi.getResumeTemplates();
        setTemplates(data);
        // Auto-select first template if none selected
        if (data.length > 0 && !selectedId) {
          onSelect(data[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch templates:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplates();
  }, [selectedId, onSelect]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="animate-spin text-slate-400 mb-2" size={32} />
        <p className="text-sm text-slate-500 font-medium">Loading templates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x scrollbar-hide -mx-2 px-2">
        {templates.map((template) => (
          <motion.div
            key={template.id}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(template.id)}
            className={`
              relative group cursor-pointer rounded-2xl border-2 transition-all overflow-hidden shrink-0 w-[240px] snap-center
              ${selectedId === template.id 
                ? 'border-accent shadow-md ring-4 ring-accent/5' 
                : 'border-slate-100 hover:border-accent bg-white'}
            `}
          >
            {/* Thumbnail */}
            <div className="aspect-[4/3] bg-slate-50 relative overflow-hidden">
              {template.thumbnail ? (
                <img 
                  src={template.thumbnail} 
                  alt={template.name}
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                  <FileText size={40} />
                  <span className="text-[10px] font-bold uppercase tracking-wider mt-2">No Preview</span>
                </div>
              )}
              
              {selectedId === template.id && (
                <div className="absolute top-2 right-2 bg-primary text-white p-1 rounded-full shadow-lg">
                  <Check size={14} />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-4 bg-white">
              <h3 className="font-bold text-slate-900 text-sm mb-1">{template.name}</h3>
              <p className="text-xs text-slate-500 line-clamp-1">{template.description || 'Professional design for your resume'}</p>
            </div>

            {/* Overlay for non-selected */}
            {selectedId !== template.id && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
            )}
          </motion.div>
        ))}
      </div>

      {templates.length === 0 && (
        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <FileText className="mx-auto text-slate-300 mb-2" size={40} />
          <p className="text-sm text-slate-500 font-medium">No templates available yet.</p>
        </div>
      )}
    </div>
  );
}
