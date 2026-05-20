'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Loader2, 
  BrainCircuit, 
  Save,
  Layers,
  Info
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface AiProviderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  provider: any | null;
}

export default function AiProviderDrawer({ isOpen, onClose, onSuccess, provider }: AiProviderDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    driver: 'openai',
    type: 'text',
    api_key: '',
    model: '',
    base_url: '',
    priority: 1,
    is_active: true
  });

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setTimeout(() => setIsVisible(true), 10);
      
      if (provider) {
        setFormData({
          name: provider.name || '',
          driver: provider.driver || 'openai',
          type: provider.type || 'text',
          api_key: '', // Don't pre-fill sensitive keys
          model: provider.model || '',
          base_url: provider.base_url || '',
          priority: provider.priority || 1,
          is_active: provider.is_active ?? true
        });
      } else {
        setFormData({
          name: '',
          driver: 'openai',
          type: 'text',
          api_key: '',
          model: '',
          base_url: '',
          priority: 1,
          is_active: true
        });
      }
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, provider]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Create a copy of formData to send
      const dataToSend = { ...formData };
      
      // If editing and api_key is empty, remove it from the payload to keep existing key
      if (provider && !dataToSend.api_key) {
        delete (dataToSend as any).api_key;
      }

      if (provider) {
        await adminApi.updateAiProvider(provider.id, dataToSend);
        toast.success('Provider updated successfully');
      } else {
        await adminApi.createAiProvider(dataToSend);
        toast.success('Provider created successfully');
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save provider');
    } finally {
      setSubmitting(false);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-3 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white bg-secondary shadow-lg shadow-secondary/20">
              <BrainCircuit size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-900 ">
                {provider ? 'Edit Provider' : 'Add AI Provider'}
              </h2>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">Configure AI Backbone</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          
          <div className="space-y-6">
            {/* Friendly Name */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Friendly Name</label>
              <input 
                required
                type="text" 
                placeholder="e.g. Groq Production"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Driver */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Driver</label>
                <select 
                  value={formData.driver}
                  onChange={e => setFormData({ ...formData, driver: e.target.value })}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none cursor-pointer"
                >
                  <option value="openai">OpenAI</option>
                  <option value="groq">Groq</option>
                  <option value="zuqo">Zuqo AI</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="google">Google (Gemini)</option>
                  <option value="anthropic">Anthropic</option>
                </select>
              </div>

              {/* Type */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Type</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({ ...formData, type: e.target.value })}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all appearance-none cursor-pointer"
                >
                  <option value="text">Text Generation</option>
                  <option value="embedding">Vector Embedding</option>
                </select>
              </div>
            </div>

            {/* API Key */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">API Key</label>
              <input 
                required={!provider}
                type="password" 
                placeholder={provider ? '••••••••••••••••' : 'sk-....'}
                value={formData.api_key}
                onChange={e => setFormData({ ...formData, api_key: e.target.value })}
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all placeholder:text-slate-300"
              />
              {provider && (
                <p className="text-[10px] font-bold text-slate-400 px-1 italic">Leave blank to keep existing key</p>
              )}
            </div>

            {/* Base URL */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Base URL (Optional)</label>
              <input 
                type="url" 
                placeholder="https://api.openai.com/v1"
                value={formData.base_url}
                onChange={e => setFormData({ ...formData, base_url: e.target.value })}
                className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Model ID */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Model ID</label>
                <input 
                  required
                  type="text" 
                  placeholder="gpt-4o"
                  value={formData.model}
                  onChange={e => setFormData({ ...formData, model: e.target.value })}
                  className="w-full h-12 px-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all placeholder:text-slate-300"
                />
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">Priority (1 = High)</label>
                <div className="relative">
                  <Layers size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    required
                    type="number" 
                    min="1"
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    className="w-full h-12 pl-12 pr-5 rounded-xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100 text-blue-700">
             <Info size={18} className="shrink-0" />
             <p className="text-[10px] font-bold leading-tight uppercase tracking-tight">
               Failover logic will attempt providers in order of priority (1 is highest). Active status determines if the provider is included in the rotation.
             </p>
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 bg-slate-50/50 flex gap-4">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl font-bold text-sm transition-all hover:bg-white text-slate-400 border border-gray-200"
          >
            Cancel
          </button>
          <button 
            onClick={(e) => {
              const form = (e.currentTarget.closest('div')?.previousSibling as HTMLFormElement);
              if (form) form.requestSubmit();
            }}
            disabled={submitting}
            className="flex-[2] h-10 bg-secondary text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-xl shadow-secondary/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {submitting ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <>
                <Save size={18} />
                <span>Save Configuration</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
