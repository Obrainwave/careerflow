'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Loader2, 
  CheckCircle2, 
  Download, 
  FileText, 
  X, 
  AlertCircle,
  Sparkles,
  Zap
} from 'lucide-react';

interface GenerationProgressProps {
  isOpen: boolean;
  onClose: () => void;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  resumeId: number | null;
  onDownload: () => void;
}

export default function GenerationProgress({ 
  isOpen, 
  onClose, 
  status, 
  resumeId, 
  onDownload 
}: GenerationProgressProps) {
  const [simulatedProgress, setSimulatedProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { label: 'Initializing Engine', icon: <Zap size={14} />, min: 0, max: 15 },
    { label: 'Applying Template', icon: <FileText size={14} />, min: 15, max: 40 },
    { label: 'Rendering High-Res PDF', icon: <Loader2 size={14} />, min: 40, max: 85 },
    { label: 'Finalizing Assets', icon: <Sparkles size={14} />, min: 85, max: 95 },
  ];

  useEffect(() => {
    if (isOpen && (status === 'pending' || status === 'processing')) {
      const interval = setInterval(() => {
        setSimulatedProgress(prev => {
          if (prev >= 95) return 95;
          const increment = Math.random() * 2;
          const next = prev + increment;
          
          // Update current step based on progress
          if (next < 15) setCurrentStep(0);
          else if (next < 40) setCurrentStep(1);
          else if (next < 85) setCurrentStep(2);
          else setCurrentStep(3);
          
          return next;
        });
      }, 200);
      return () => clearInterval(interval);
    } else if (status === 'ready') {
      setSimulatedProgress(100);
    }
  }, [isOpen, status]);

  if (!isOpen) return null;

  const isReady = status === 'ready';
  const isFailed = status === 'failed';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl shadow-blue-500/20 overflow-hidden border border-slate-100"
        >
          {/* Header */}
          <div className="p-8 pb-0 flex justify-between items-start">
            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner">
              {isReady ? <CheckCircle2 size={24} /> : isFailed ? <AlertCircle size={24} className="text-red-500" /> : <Loader2 size={24} className="animate-spin" />}
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-8 pt-4 space-y-4 pb-4">
            <div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                {isReady ? 'Your Resume is Ready!' : isFailed ? 'Generation Failed' : 'Crafting Your Resume'}
              </h3>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                {isReady 
                  ? 'Your professional resume has been successfully generated and is ready for download.' 
                  : isFailed 
                    ? 'Something went wrong during the PDF generation. Please try again or contact support.'
                    : 'Our AI-powered engine is applying your selected template and rendering a high-fidelity PDF.'}
              </p>
            </div>

            {/* Progress Bar Area */}
            {!isFailed && (
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">
                    {isReady ? 'Process Complete' : steps[currentStep].label}
                  </span>
                  <span className="text-lg font-black text-slate-900">
                    {Math.round(simulatedProgress)}%
                  </span>
                </div>
                
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${simulatedProgress}%` }}
                    className={`h-full transition-all duration-300 ease-out ${
                      isReady ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]' : 'bg-blue-600 shadow-[0_0_12px_rgba(37,99,235,0.4)]'
                    }`}
                  />
                </div>

                {/* Steps Visualizer (Only when not ready) */}
                {!isReady && (
                  <div className="flex justify-between px-1">
                    {steps.map((step, idx) => (
                      <div 
                        key={idx} 
                        className={`flex flex-col items-center gap-1 transition-all duration-500 ${
                          currentStep >= idx ? 'opacity-100' : 'opacity-20'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg ${currentStep === idx ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-400'}`}>
                          {step.icon}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2">
              {isReady ? (
                <button 
                  onClick={onDownload}
                  className="w-full py-2 bg-secondary text-white rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-secondary/80 transition-all shadow-xl shadow-slate-900/20 active:scale-[0.98]"
                >
                  <Download size={20} />
                  <span>Download PDF Resume</span>
                </button>
              ) : isFailed ? (
                <button 
                  onClick={onClose}
                  className="w-full py-2 bg-red-50 text-red-600 rounded-xl font-bold hover:bg-red-100 transition-all"
                >
                  Close and Try Again
                </button>
              ) : (
                <div className="text-center py-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 animate-pulse">
                    Please do not close this window
                  </p>
                </div>
              )}
            </div>
          </div>
          
          {/* Footer Decoration */}
          <div className="bg-slate-50 p-4 text-center border-t border-slate-100">
             <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2">
               <Zap size={10} className="text-blue-500" /> Powered by ZuqoLab CareerFlow PDF Engine
             </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
