'use client';

import React from 'react';
import { Check } from 'lucide-react';

interface ResumeStepperProps {
  activeStep: number;
}

const steps = [
  { id: 1, label: 'Personal Info' },
  { id: 2, label: 'Education' },
  { id: 3, label: 'Experience' },
  { id: 4, label: 'Skills' },
  { id: 5, label: 'Preview & Download' },
];

export default function ResumeStepper({ activeStep }: ResumeStepperProps) {
  return (
    <div className="flex items-center justify-between max-w-4xl mx-auto mb-12">
      {steps.map((step, index) => (
        <React.Fragment key={step.id}>
          <div className="flex flex-col items-center gap-3 relative">
            <div 
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                activeStep > step.id 
                  ? 'bg-[var(--secondary)] text-white' 
                  : activeStep === step.id 
                    ? 'bg-[var(--secondary)] text-white ring-4 ring-blue-100' 
                    : 'bg-white border-2 border-soft text-soft'
              }`}
            >
              {activeStep > step.id ? <Check size={16} /> : step.id}
            </div>
            <span 
              className={`text-[13px] font-bold whitespace-nowrap transition-colors duration-300 ${
                activeStep === step.id ? 'text-[var(--primary)]' : 'text-softer'
              }`}
            >
              {step.label}
            </span>
          </div>
          
          {index < steps.length - 1 && (
            <div className="flex-1 h-[2px] mx-4 mb-8 bg-soft overflow-hidden">
              <div 
                className="h-full bg-[var(--secondary)] transition-all duration-500 ease-in-out"
                style={{ width: activeStep > step.id ? '100%' : '0%' }}
              />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
