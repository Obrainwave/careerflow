'use client';

import React, { useState } from 'react';
import { DraggableModal } from './DraggableModal';
import { BookOpen, Search, Loader2 } from 'lucide-react';

export function DraggableDictionary({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [word, setWord] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchDictionary = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!word.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.trim())}`);
      const data = await res.json();
      
      if (!res.ok) {
        setError(data.title || 'Word not found');
      } else {
        setResult(data[0]);
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DraggableModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Dictionary" 
      icon={<BookOpen size={16} />}
      width="w-80"
      defaultPosition={{ x: window.innerWidth - 350, y: 150 }}
    >
      <form onSubmit={searchDictionary} className="relative mb-4">
        <input 
          type="text" 
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Search word..."
          className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm font-medium focus:border-blue-500 outline-none"
        />
        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
        <button type="submit" className="hidden">Search</button>
      </form>

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 size={24} className="animate-spin text-blue-500" />
        </div>
      )}

      {error && (
        <div className="text-center py-6 text-sm text-red-500 font-medium">
          {error}
        </div>
      )}

      {result && !loading && !error && (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-black text-slate-800">{result.word}</h3>
            {result.phonetics?.[0]?.text && (
              <p className="text-sm text-slate-500 font-mono">{result.phonetics[0].text}</p>
            )}
          </div>

          {result.meanings?.slice(0, 2).map((meaning: any, i: number) => (
            <div key={i} className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-2 block">
                {meaning.partOfSpeech}
              </span>
              <ul className="list-disc list-inside space-y-2">
                {meaning.definitions.slice(0, 2).map((def: any, j: number) => (
                  <li key={j} className="text-sm text-slate-700">
                    <span className="text-slate-600">{def.definition}</span>
                    {def.example && (
                      <p className="text-xs text-slate-500 italic mt-1 ml-4">"{def.example}"</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </DraggableModal>
  );
}
