'use client';

import React, { useState } from 'react';
import { DraggableModal } from './DraggableModal';
import { Calculator } from 'lucide-react';

export function DraggableCalculator({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');

  const handleNum = (num: string) => {
    if (display === '0' || display === 'Error') {
      setDisplay(num);
    } else {
      setDisplay(display + num);
    }
  };

  const handleOp = (op: string) => {
    setEquation(display + ' ' + op + ' ');
    setDisplay('0');
  };

  const calculate = () => {
    try {
      // Basic safe evaluation for calculator
      const sanitized = (equation + display).replace(/[^-()\d/*+.]/g, '');
      // eslint-disable-next-line no-eval
      const result = eval(sanitized);
      setDisplay(String(result));
      setEquation('');
    } catch (e) {
      setDisplay('Error');
      setEquation('');
    }
  };

  const clear = () => {
    setDisplay('0');
    setEquation('');
  };

  return (
    <DraggableModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Calculator" 
      icon={<Calculator size={16} />}
      width="w-64"
      defaultPosition={{ x: window.innerWidth - 300, y: 100 }}
    >
      <div className="bg-slate-100 p-3 rounded-xl mb-4 text-right">
        <div className="text-xs text-slate-400 h-4">{equation}</div>
        <div className="text-2xl font-mono font-bold text-slate-800 truncate">{display}</div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <button onClick={clear} className="col-span-2 bg-red-100 text-red-600 hover:bg-red-200 py-2 rounded-lg font-bold transition-colors">C</button>
        <button onClick={() => setDisplay(display.slice(0, -1) || '0')} className="bg-slate-200 text-slate-700 hover:bg-slate-300 py-2 rounded-lg font-bold transition-colors">⌫</button>
        <button onClick={() => handleOp('/')} className="bg-blue-100 text-blue-600 hover:bg-blue-200 py-2 rounded-lg font-bold transition-colors">÷</button>

        <button onClick={() => handleNum('7')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">7</button>
        <button onClick={() => handleNum('8')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">8</button>
        <button onClick={() => handleNum('9')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">9</button>
        <button onClick={() => handleOp('*')} className="bg-blue-100 text-blue-600 hover:bg-blue-200 py-2 rounded-lg font-bold transition-colors">×</button>

        <button onClick={() => handleNum('4')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">4</button>
        <button onClick={() => handleNum('5')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">5</button>
        <button onClick={() => handleNum('6')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">6</button>
        <button onClick={() => handleOp('-')} className="bg-blue-100 text-blue-600 hover:bg-blue-200 py-2 rounded-lg font-bold transition-colors">-</button>

        <button onClick={() => handleNum('1')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">1</button>
        <button onClick={() => handleNum('2')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">2</button>
        <button onClick={() => handleNum('3')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">3</button>
        <button onClick={() => handleOp('+')} className="bg-blue-100 text-blue-600 hover:bg-blue-200 py-2 rounded-lg font-bold transition-colors">+</button>

        <button onClick={() => handleNum('0')} className="col-span-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">0</button>
        <button onClick={() => handleNum('.')} className="bg-slate-50 border border-slate-200 hover:bg-slate-100 py-2 rounded-lg font-bold transition-colors">.</button>
        <button onClick={calculate} className="bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-lg font-bold transition-colors">=</button>
      </div>
    </DraggableModal>
  );
}
