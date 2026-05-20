'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Zap, X, Check, Sparkles, TrendingUp, Mail, ArrowRight } from 'lucide-react';
import AdvertModal from '../../components/AdvertModal';

export default function PromoCard() {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isAdvertOpen, setIsAdvertOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openDetails = () => setIsDetailsOpen(true);
  const closeDetails = () => setIsDetailsOpen(false);

  const handleInquireClick = () => {
    closeDetails();
    setIsAdvertOpen(true);
  };

  return (
    <>
      {/* Pinned Job Promo Card */}
      <div className="p-6 rounded-[1rem] bg-gradient-to-br from-blue-600 to-indigo-700 text-white space-y-4 shadow-xl shadow-blue-500/20">
        <Zap className="text-yellow-400 fill-yellow-400" size={30} />
        <h4 className="font-black text-xl leading-tight">Post a Pinned Job</h4>
        <p className="text-sm text-blue-100 font-medium">Get 10x more applications by pinning your job at the top.</p>
        <button 
          onClick={openDetails}
          className="w-full py-3 bg-white text-blue-600 rounded-xl text-xs md:text-sm font-black uppercase tracking-widest hover:bg-blue-50 transition-all cursor-pointer"
        >
          Learn More
        </button>
      </div>

      {/* Details Modal */}
      {isDetailsOpen && mounted && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-3 overflow-y-auto">
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={closeDetails}
          />
          
          <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl animate-in zoom-in-95 duration-300 my-auto overflow-hidden border border-slate-100">
            {/* Top Glowing Header Banner */}
            <div className="relative p-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-400/10 rounded-full blur-xl -ml-12 -mb-12" />
              
              <button 
                onClick={closeDetails}
                className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-full transition-all cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-black uppercase tracking-widest text-yellow-300">
                  <Sparkles size={12} className="fill-yellow-300" />
                  Premium Placement
                </div>
                <h3 className="text-xl md:text-3xl font-black tracking-tight leading-none">Supercharge Your Hiring</h3>
                <p className="text-blue-100 text-sm font-medium">Pin your job to the top and attract stellar talent instantly.</p>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-8 md:p-10 space-y-8">
              {/* Core Value Props */}
              <div className="space-y-5">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Why Pin Your Job?</h4>
                
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 shrink-0 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                      <Zap size={20} className="fill-blue-100" />
                    </div>
                    <div>
                      <h5 className="font-black text-sm text-slate-800">10x Application Boost</h5>
                      <p className="text-xs text-slate-500 font-medium mt-1">Get unmatched candidate reach by placing your listing above all standard job search results.</p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 shrink-0 bg-yellow-50 text-yellow-600 rounded-xl flex items-center justify-center">
                      <Sparkles size={20} className="fill-yellow-100" />
                    </div>
                    <div>
                      <h5 className="font-black text-sm text-slate-800">Glowing 'Featured' Badge</h5>
                      <p className="text-xs text-slate-500 font-medium mt-1">Stand out aesthetically from regular listings with a unique premium highlight and priority design status.</p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-10 h-10 shrink-0 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                      <TrendingUp size={20} />
                    </div>
                    <div>
                      <h5 className="font-black text-sm text-slate-800">Maximum Click-Through</h5>
                      <p className="text-xs text-slate-500 font-medium mt-1">Pinned positions get primary user attention on both mobile discovery views and standard desktop layouts.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing or Offer Card */}
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-3xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pinning Options</p>
                  <p className="text-xs font-bold text-slate-600 mt-1">Tailored campaigns based on duration & reach.</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-400 line-through mr-1.5">$149</span>
                  <span className="text-2xl font-black text-blue-600">$99</span>
                  <span className="text-[10px] font-bold text-slate-400 block">per month</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button 
                  onClick={closeDetails}
                  className="w-full sm:w-1/3 h-12 bg-slate-50 hover:bg-slate-100 text-slate-700 font-black uppercase tracking-widest text-xs rounded-2xl transition-all cursor-pointer border border-slate-100"
                >
                  Close
                </button>
                <button 
                  onClick={handleInquireClick}
                  className="w-full sm:w-2/3 h-12 bg-blue-600 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Inquire to Pin</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Advert Inquiry Modal */}
      <AdvertModal 
        isOpen={isAdvertOpen} 
        onClose={() => setIsAdvertOpen(false)} 
      />
    </>
  );
}
