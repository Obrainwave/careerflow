'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  BrainCircuit, 
  Layers,
  Edit,
  AlertTriangle,
  X,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import AiProviderDrawer from './AiProviderDrawer';

export default function AiProvidersPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<any | null>(null);
  
  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [providerToDelete, setProviderToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    setLoading(true);
    try {
      const response = await adminApi.getAiProviders();
      setProviders(response.data || []);
    } catch (error) {
      console.error('Failed to fetch providers:', error);
      toast.error('Failed to load AI providers');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (provider: any | null = null) => {
    setEditingProvider(provider);
    setIsDrawerOpen(true);
  };

  const openDeleteModal = (provider: any) => {
    setProviderToDelete(provider);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setProviderToDelete(null);
    setIsDeleting(false);
  };

  const confirmDelete = async () => {
    if (!providerToDelete) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteAiProvider(providerToDelete.id);
      toast.success('Provider deleted successfully');
      fetchProviders();
      closeDeleteModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete provider');
      setIsDeleting(false);
    }
  };

  const toggleStatus = async (provider: any) => {
    try {
      await adminApi.updateAiProvider(provider.id, { is_active: !provider.is_active });
      toast.success(`Provider ${!provider.is_active ? 'activated' : 'deactivated'}`);
      fetchProviders();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">AI Provider Management</h1>
          <p className="text-sm mt-1 text-slate-500 font-semibold ">
            Configure models and failover priorities for content processing.
          </p>
        </div>
        <button 
          onClick={() => handleOpenDrawer()}
          className="flex items-center gap-2 px-6 py-2 bg-secondary text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={20} />
          <span>Add Provider</span>
        </button>
      </div>

      {/* Providers Table Card */}
      <div className="rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/50 border-b border-slate-100">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Provider</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Model</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Type</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Priority</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                [...Array(3)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={6} className="px-8 py-10">
                      <div className="h-12 bg-slate-50 rounded-2xl w-full" />
                    </td>
                  </tr>
                ))
              ) : providers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                      <BrainCircuit size={32} />
                    </div>
                    <p className="text-slate-400 font-bold italic">No AI providers configured yet.</p>
                  </td>
                </tr>
              ) : (
                providers.map((provider, idx) => (
                  <motion.tr 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={provider.id} 
                    className="transition-colors group hover:bg-slate-50/50"
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black bg-secondary/10 text-secondary uppercase">
                          {provider.name[0]}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">{provider.name}</span>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{provider.driver}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <code className="text-xs font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                        {provider.model}
                      </code>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        provider.type === 'text' 
                          ? 'bg-blue-50 text-blue-600' 
                          : 'bg-purple-50 text-purple-600'
                      }`}>
                        {provider.type}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-xl text-xs font-black text-slate-600 border border-slate-100">
                        <Layers size={14} className="text-slate-400" />
                        {provider.priority}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <button 
                        onClick={() => toggleStatus(provider)}
                        className="flex items-center gap-2 group/status"
                      >
                        {provider.is_active ? (
                          <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-500">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 group-hover/status:text-slate-400">Inactive</span>
                        )}
                      </button>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleOpenDrawer(provider)}
                          className="p-2.5 rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-secondary hover:shadow-md transition-all"
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          onClick={() => openDeleteModal(provider)}
                          className="p-2.5 rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-red-500 hover:shadow-md transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AiProviderDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        onSuccess={fetchProviders} 
        provider={editingProvider} 
      />

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDeleteModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-md rounded-[1.5rem] shadow-2xl relative z-10 overflow-hidden bg-white border border-slate-100"
            >
              <div className="p-8 text-center space-y-6">
                <div className="w-15 h-15 bg-red-50 rounded-xl flex items-center justify-center mx-auto text-red-500 relative">
                  <AlertTriangle size={30} />
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute inset-0 bg-red-500/10 rounded-3xl -z-10"
                  />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Delete Provider?</h3>
                  <p className="text-sm font-semibold text-slate-500">
                    Are you sure you want to delete <span className="text-slate-900 font-bold">"{providerToDelete?.name}"</span>? This action cannot be undone.
                  </p>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={closeDeleteModal}
                    className="flex-1 h-12 rounded-2xl font-black uppercase tracking-widest text-xs bg-slate-100 text-slate-400 hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmDelete}
                    disabled={isDeleting}
                    className="flex-1 h-12 bg-red-500 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-red-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isDeleting ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <>
                        <Trash2 size={16} />
                        <span>Delete Now</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              
              <button 
                onClick={closeDeleteModal}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 text-slate-300 transition-colors"
              >
                <X size={20} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
