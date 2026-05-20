'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  ShieldCheck, 
  CreditCard,
  CheckCircle2,
  XCircle,
  Loader2,
  Settings,
  Key,
  Globe,
  ChevronDown
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function AdminGatewaysPage() {
  const [gateways, setGateways] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingGateway, setEditingGateway] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    driver: '',
    config: {
      secret_key: '',
      public_key: '',
      merchant_id: '',
    },
    is_active: true
  });

  useEffect(() => {
    fetchGateways();
  }, []);

  const fetchGateways = async () => {
    try {
      const data = await adminApi.getPaymentGateways();
      setGateways(data);
    } catch (err) {
      console.error('Failed to fetch gateways:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = (gw: any | null = null) => {
    if (gw) {
      setEditingGateway(gw);
      setFormData({
        name: gw.name,
        driver: gw.driver,
        config: {
          secret_key: gw.config?.secret_key || '',
          public_key: gw.config?.public_key || '',
          merchant_id: gw.config?.merchant_id || '',
        },
        is_active: gw.is_active
      });
    } else {
      setEditingGateway(null);
      setFormData({
        name: '',
        driver: '',
        config: {
          secret_key: '',
          public_key: '',
          merchant_id: '',
        },
        is_active: true
      });
    }
    setIsDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingGateway) {
        await adminApi.updatePaymentGateway(editingGateway.id, formData);
      } else {
        await adminApi.createPaymentGateway(formData);
      }
      setIsDrawerOpen(false);
      fetchGateways();
    } catch (err) {
      alert('Failed to save gateway');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this gateway?')) return;
    try {
      await adminApi.deletePaymentGateway(id);
      fetchGateways();
    } catch (err) {
      alert('Failed to delete gateway');
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-[var(--primary)]">Payment Gateways</h1>
          <p className="text-soft mt-2 font-medium">Configure and toggle active payment drivers for your platform.</p>
        </div>
        <button 
          onClick={() => handleOpenDrawer()}
          className="flex items-center justify-center gap-2 px-8 py-2 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Plus size={20} />
          Add Gateway
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
        {loading && gateways.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <Loader2 className="animate-spin text-[var(--secondary)] mx-auto mb-4" size={40} />
            <p className="font-bold text-soft">Loading gateways...</p>
          </div>
        ) : (
          gateways.map((gw) => (
            <div key={gw.id} className="p-6 bg-white rounded-[1rem] shadow-premium border border-soft group hover:border-[var(--secondary)] transition-all flex flex-col relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <div className="w-12 h-12 rounded-xl bg-soft/30 flex items-center justify-center text-[var(--primary)] group-hover:bg-[var(--secondary)]/10 group-hover:text-[var(--secondary)] transition-colors">
                  <CreditCard size={32} />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleOpenDrawer(gw)}
                    className="p-3 bg-soft/50 rounded-xl text-soft hover:text-[var(--secondary)] transition-all"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(gw.id)}
                    className="p-3 bg-soft/50 rounded-xl text-soft hover:text-red-500 transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <h3 className="text-md md:text-xl font-black text-[var(--primary)] mb-1">{gw.name}</h3>
              <p className="text-[8px] md:text-[10px] font-bold text-softer uppercase tracking-widest mb-4">{gw.driver} driver</p>

              <div className="space-y-4 flex-1">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-soft/20 border border-gray-200">
                  <ShieldCheck size={18} className="text-emerald-500" />
                  <span className="text-xs font-bold text-soft">SSL Encrypted</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-soft/20 border border-gray-200">
                  <Key size={18} className="text-amber-500" />
                  <span className="text-xs font-bold text-soft">Keys Configured</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-soft flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {gw.is_active ? (
                    <div className="flex items-center gap-1.5 px-4 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-full text-[10px] font-black uppercase">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-full text-[10px] font-black uppercase">
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      Inactive
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-black text-softer uppercase tracking-widest">v1.0.0</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Drawer */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2">
          <div className="absolute inset-0 bg-[var(--primary)]/20 backdrop-blur-md" onClick={() => setIsDrawerOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white rounded-[0.5rem] md:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-8 duration-500">
            <div className="px-6 py-3 md:px-10 md:py-6 border-b border-soft flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-2 md:p-3 bg-[var(--secondary)]/10 text-[var(--secondary)] rounded-2xl">
                  <Settings size={24} />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-[var(--primary)]">{editingGateway ? 'Configure Gateway' : 'New Gateway'}</h2>
                  <p className="text-soft font-medium mt-1 text-xs md:text-sm">Set up your API credentials and status.</p>
                </div>
              </div>
              <button onClick={() => setIsDrawerOpen(false)} className="p-2 md:p-3 bg-soft/50 rounded-2xl text-soft hover:bg-soft transition-all">
                <XCircle size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 md:p-10 space-y-6 md:space-y-8 overflow-y-auto custom-scrollbar flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Display Name</label>
                  <input 
                    type="text" required
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g. Paystack"
                    className="w-full h-12 px-6 rounded-xl bg-soft/50 border border-secondary/20 focus:border-blue-100 outline-none font-bold text-sm transition-all"
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-[var(--primary)] px-1">Driver Identifier</label>
                  <div className="relative">
                    <select 
                      required
                      value={formData.driver}
                      onChange={e => {
                        const driver = e.target.value;
                        let name = formData.name;
                        if (!editingGateway) {
                          if (driver === 'paystack') name = 'Paystack';
                          else if (driver === 'flutterwave') name = 'Flutterwave';
                          else if (driver === 'monnify') name = 'Monnify';
                          else if (driver === 'nowpayments') name = 'NowPayments';
                        }
                        setFormData({...formData, driver, name});
                      }}
                      disabled={!!editingGateway}
                      className="w-full h-12 pl-6 pr-10 rounded-xl bg-soft/50 border border-secondary/20 focus:border-blue-100 outline-none font-bold text-sm transition-all disabled:opacity-50 cursor-pointer appearance-none"
                    >
                      <option value="">Select Gateway Driver</option>
                      <option value="paystack">Paystack</option>
                      <option value="flutterwave">Flutterwave</option>
                      <option value="monnify">Monnify</option>
                      <option value="nowpayments">NowPayments (Cryptocurrency)</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                  </div>
                </div>
              </div>

              <div className="p-8 rounded-[2rem] bg-soft/30 border border-soft space-y-6">
                <div className="flex items-center gap-2 mb-2">
                  <Key size={18} className="text-[var(--secondary)]" />
                  <h4 className="text-sm font-black text-[var(--primary)] uppercase tracking-wider">API Configuration</h4>
                </div>
                
                {/* Secret Key / API Key Input */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-soft px-1">
                    {formData.driver === 'nowpayments' ? 'API Key' : 'Secret Key'}
                  </label>
                  <input 
                    type="password"
                    required
                    value={formData.config.secret_key}
                    onChange={e => setFormData({
                      ...formData, 
                      config: { ...formData.config, secret_key: e.target.value }
                    })}
                    placeholder={
                      formData.driver === 'nowpayments' 
                        ? 'e.g. 7Z5W8G1-XXXXXXX-XXXXXXX-XXXXXXX' 
                        : 'e.g. sk_live_...'
                    }
                    className="w-full h-12 px-5 rounded-xl bg-white border border-secondary/20 focus:border-blue-200 outline-none font-bold text-sm"
                  />
                </div>

                {/* Public Key / IPN Secret Input */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-soft px-1">
                    {formData.driver === 'nowpayments' ? 'IPN Secret Key' : (formData.driver === 'monnify' ? 'API Key / Public Key' : 'Public Key')}
                  </label>
                  <input 
                    type={formData.driver === 'nowpayments' ? 'password' : 'text'}
                    required
                    value={formData.config.public_key}
                    onChange={e => setFormData({
                      ...formData, 
                      config: { ...formData.config, public_key: e.target.value }
                    })}
                    placeholder={
                      formData.driver === 'nowpayments' 
                        ? 'e.g. ipn_secret_...' 
                        : (formData.driver === 'monnify' ? 'e.g. MK_PROD_...' : 'e.g. pk_live_...')
                    }
                    className="w-full h-12 px-5 rounded-xl bg-white border border-secondary/20 focus:border-blue-200 outline-none font-bold text-sm"
                  />
                </div>

                {/* Monnify Contract Code / Merchant ID Input */}
                {formData.driver === 'monnify' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-soft px-1">Contract Code / Merchant ID</label>
                    <input 
                      type="text"
                      required
                      value={formData.config.merchant_id || ''}
                      onChange={e => setFormData({
                        ...formData, 
                        config: { ...formData.config, merchant_id: e.target.value }
                      })}
                      placeholder="e.g. 1234567890"
                      className="w-full h-12 px-5 rounded-xl bg-white border border-secondary/20 focus:border-blue-200 outline-none font-bold text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <input 
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={e => setFormData({...formData, is_active: e.target.checked})}
                  className="w-6 h-6 rounded-lg accent-emerald-500"
                />
                <label htmlFor="is_active" className="text-sm font-bold text-emerald-800 cursor-pointer flex-1"> Enable this gateway for all payments</label>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="flex-1 h-12 rounded-xl font-bold text-soft border-1 border-soft hover:bg-soft/10 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="flex-[2] h-12 bg-[var(--primary)] text-white rounded-xl font-black shadow-premium hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center"
                >
                  {loading ? <Loader2 className="animate-spin" size={24} /> : editingGateway ? 'Update Gateway' : 'Save Gateway'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
