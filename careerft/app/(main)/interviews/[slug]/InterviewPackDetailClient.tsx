'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import AdSlot from '../../components/AdSlot';

export default function InterviewPackDetailClient({ questions }: { questions: any[] }) {
  const [openIndexes, setOpenIndexes] = useState<number[]>([0]); // Open first by default

  const toggleAccordion = (index: number) => {
    if (openIndexes.includes(index)) {
      setOpenIndexes(openIndexes.filter(i => i !== index));
    } else {
      setOpenIndexes([...openIndexes, index]);
    }
  };

  if (!questions || questions.length === 0) {
    return (
      <div className="bg-slate-50 rounded-3xl border border-slate-100 p-8 text-center">
        <p className="text-slate-500 font-medium">No questions have been added to this pack yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <AdSlot page="interview_details" position="in_feed" className="mb-4" />
      {questions.map((q: any, index: number) => {
        const isOpen = openIndexes.includes(index);

        return (
          <div
            key={q.id}
            className={`bg-white border rounded-2xl overflow-hidden transition-all duration-300 ${isOpen ? 'border-[#071275]/20 shadow-md' : 'border-slate-100 shadow-sm hover:border-slate-200 hover:shadow-md'}`}
          >
            <button
              onClick={() => toggleAccordion(index)}
              className="flex justify-between items-center w-full px-3 md:px-6 py-4 md:py-6 text-left focus:outline-none focus:bg-slate-50 transition-colors"
            >
              <h3 className={`font-black text-md md:text-lg pr-4 ${isOpen ? 'text-secondary' : 'text-primary'}`}>
                {q.question}
              </h3>
              <div className={`p-1 md:p-2 rounded-full flex-shrink-0 transition-colors ${isOpen ? 'bg-[#071275]/10 text-[#071275]' : 'bg-slate-50 text-slate-400 group-hover:text-slate-600'}`}>
                {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </div>
            </button>

            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}
            >
              <div className="px-3 md:px-6 py-6 pt-0 space-y-6">
                <div className="pt-6 border-t border-slate-100">
                  <h4 className="text-xs font-black uppercase tracking-widest text-[#071275] mb-3">Expected Response</h4>
                  <div className="text-slate-600 font-medium leading-relaxed whitespace-pre-wrap">
                    {q.expected_response}
                  </div>
                </div>

                {q.explanation && (
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">Explanation</h4>
                    <div
                      className="prose prose-sm prose-slate max-w-none text-slate-600 !text-[13px] !md:text-md"
                      dangerouslySetInnerHTML={{ __html: q.explanation }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
