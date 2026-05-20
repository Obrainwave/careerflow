'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  FileText,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import TemplateDrawer from './TemplateDrawer';

export default function ResumeTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getResumeTemplates();
      setTemplates(data);
    } catch (error) {
      toast.error('Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      setSelectedTemplate(null);
      setDrawerOpen(true);
    }
  }, []);

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    
    setIsDeleting(true);
    try {
      await adminApi.deleteResumeTemplate(deleteId);
      toast.success('Template deleted or deactivated');
      setDeleteId(null);
      fetchTemplates();
    } catch (error) {
      toast.error('Failed to delete template');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resume Templates</h1>
          <p className="text-slate-500 text-sm mt-1">Manage dynamic Mustache-powered resume designs</p>
        </div>
        <button 
          onClick={() => {
            setSelectedTemplate(null);
            setDrawerOpen(true);
          }}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl hover:bg-secondary/80 transition-all font-semibold shadow-sm"
        >
          <Plus size={18} />
          <span>New Template</span>
        </button>
      </div>

      {/* Filters & Stats */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 mb-6 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text"
            placeholder="Search templates..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-slate-900 transition-all text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-4 text-sm font-medium">
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {templates.filter(t => t.is_active).length} Active
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 text-slate-500 rounded-lg">
            {templates.length} Total
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredTemplates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <div 
              key={template.id} 
              className="group bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-slate-50 overflow-hidden border-b border-slate-100">
                {template.thumbnail ? (
                  <img 
                    src={template.thumbnail} 
                    alt={template.name}
                    className="w-full h-full object-contain p-2 transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <FileText size={48} />
                  </div>
                )}
                <div className="absolute top-3 right-3 flex gap-2">
                  {template.in_use && (
                    <div className="bg-amber-500 text-white px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 text-[10px] font-bold" title="Resumes have been generated using this template">
                      <Users size={10} />
                      {template.resumes_count}
                    </div>
                  )}
                  {template.is_active ? (
                    <div className="bg-emerald-500 text-white p-1 rounded-full shadow-sm" title="Active">
                      <CheckCircle2 size={16} />
                    </div>
                  ) : (
                    <div className="bg-slate-400 text-white px-2 py-0.5 rounded-md shadow-sm flex items-center gap-1 text-[10px] font-bold" title="Archived">
                      <Clock size={12} />
                      Archived
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-bold text-slate-900 group-hover:text-slate-700 transition-colors text-base flex items-center gap-2">
                      {template.name}
                      {!template.is_active && (
                        <span className="bg-slate-100 text-slate-400 text-[9px] px-2 py-0.5 rounded-md font-black uppercase tracking-widest border border-slate-200">
                          Archived
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                        v{template.version}.0
                      </p>
                      {template.in_use && (
                        <span className="text-[10px] text-amber-600 font-bold uppercase tracking-widest flex items-center gap-1">
                          <Users size={9} /> {template.resumes_count > 1 ? `${template.resumes_count} resumes` : ' resume'} generated
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        setSelectedTemplate(template);
                        setDrawerOpen(true);
                      }}
                      className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-all"
                      title="Edit Template"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(template.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      title="Delete Template"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                <p className="text-sm text-slate-600 line-clamp-2 mb-4 flex-1">
                  {template.description || 'No description provided.'}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-slate-50 mt-auto">
                   <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      <Clock size={12} />
                      {new Date(template.created_at).toLocaleDateString()}
                   </div>
                   <button 
                      onClick={() => {
                        setSelectedTemplate(template);
                        setDrawerOpen(true);
                      }}
                      className="text-xs font-bold text-slate-900 flex items-center gap-1.5 hover:gap-2 transition-all"
                   >
                     Manage <Plus size={14} />
                   </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mb-4">
            <FileText size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No templates found</h3>
          <p className="text-slate-500 max-w-xs mx-auto mt-1">
            {search ? `No templates matching "${search}"` : "Get started by creating your first resume template."}
          </p>
          {!search && (
            <button 
              onClick={() => setDrawerOpen(true)}
              className="mt-6 px-6 py-2 bg-slate-900 text-white rounded-xl font-bold text-sm shadow-sm hover:shadow-md transition-all"
            >
              Create Template
            </button>
          )}
        </div>
      )}

      {/* Template Drawer */}
      {drawerOpen && (
        <TemplateDrawer 
          isOpen={drawerOpen} 
          onClose={() => {
            setDrawerOpen(false);
            setSelectedTemplate(null);
          }} 
          template={selectedTemplate}
          onSuccess={fetchTemplates}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-3xl px-8 py-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center mb-6">
              <AlertTriangle size={28} className="text-rose-500" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Delete Template?</h3>
            <p className="text-slate-500 text-sm mt-2 leading-relaxed">
              Are you sure you want to delete this template? If any resumes are currently using it, the system will <span className="font-bold text-slate-900">deactivate</span> it instead to preserve user data.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-8">
              <button 
                onClick={() => setDeleteId(null)}
                className="py-3 px-6 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="py-3 px-6 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20 disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
