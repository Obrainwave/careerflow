'use client';

import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  Globe, 
  Mail, 
  Cpu, 
  ShieldCheck, 
  Loader2,
  RefreshCw,
  Search,
  Layout
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface SettingItem {
  id: number;
  key: string;
  value: any;
  group: string;
  type: string;
  label: string | null;
  description: string | null;
}

type SettingsData = Record<string, SettingItem[]>;

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getSettings();
      setSettings(data);
    } catch (err) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleValueChange = (group: string, key: string, newValue: any) => {
    if (!settings) return;
    
    const updatedGroup = settings[group].map(item => 
      item.key === key ? { ...item, value: newValue } : item
    );
    
    setSettings({
      ...settings,
      [group]: updatedGroup
    });
  };

  const handleSave = async () => {
    if (!settings) return;
    
    setSaving(true);
    try {
      // Flatten all settings for the API
      const flatSettings = Object.values(settings).flat().map(item => ({
        key: item.key,
        value: item.value
      }));
      
      await adminApi.updateSettings(flatSettings);
      toast.success('Settings updated successfully');
    } catch (err) {
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'email', label: 'Email & Notifications', icon: Mail },
    { id: 'ai', label: 'AI & Search', icon: Cpu },
    { id: 'ats', label: 'Proctoring & ATS', icon: ShieldCheck },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#071275] tracking-tight flex items-center gap-3">
            <Settings size={32} className="text-blue-600" />
            System Settings
          </h1>
          <p className="text-slate-500 font-medium mt-1">Configure global platform behavior and integrations.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${
                  activeTab === tab.id 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 scale-[1.02]' 
                    : 'bg-white text-slate-500 hover:bg-slate-50 border border-transparent'
                }`}
              >
                <Icon size={20} />
                {tab.label}
              </button>
            );
          })}
        </aside>

        {/* Settings Content */}
        <div className="lg:col-span-9 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-10 space-y-10">
            {settings && settings[activeTab] ? (
              <>
                {settings[activeTab].map((item) => (
                  <div key={item.key} className="space-y-4">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="max-w-md">
                        <label className="text-sm font-black text-[#071275] uppercase tracking-widest flex items-center gap-2">
                          {item.label || item.key.replace(/_/g, ' ')}
                        </label>
                        <p className="text-xs text-slate-500 font-medium mt-1">{item.description}</p>
                      </div>
                      
                      <div className="flex-1 max-w-lg">
                        {item.type === 'textarea' ? (
                          <textarea 
                            value={item.value || ''}
                            onChange={(e) => handleValueChange(activeTab, item.key, e.target.value)}
                            className="w-full px-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 focus:bg-white transition-all text-sm font-medium min-h-[120px]"
                          />
                        ) : item.type === 'boolean' ? (
                          <button 
                            onClick={() => handleValueChange(activeTab, item.key, item.value === 'true' ? 'false' : 'true')}
                            className={`relative w-14 h-8 rounded-full transition-colors ${item.value === 'true' ? 'bg-green-500' : 'bg-slate-200'}`}
                          >
                            <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform ${item.value === 'true' ? 'translate-x-6' : ''}`} />
                          </button>
                        ) : (
                          <input 
                            type="text"
                            value={item.value || ''}
                            onChange={(e) => handleValueChange(activeTab, item.key, e.target.value)}
                            className="w-full px-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 focus:bg-white transition-all text-sm font-bold"
                          />
                        )}
                      </div>
                    </div>
                    <div className="h-px bg-slate-50 w-full" />
                  </div>
                ))}
                
                {/* Save Section at bottom of card */}
                <div className="flex justify-end pt-6">
                  <button 
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center justify-center gap-2 px-10 py-4 bg-[#071275] text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                    {saving ? 'Applying Changes...' : `Save ${tabs.find(t => t.id === activeTab)?.label} Settings`}
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-20 text-slate-400 font-bold italic">
                No settings found for this category.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
