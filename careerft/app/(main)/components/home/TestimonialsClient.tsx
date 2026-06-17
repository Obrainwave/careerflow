'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Star } from 'lucide-react';
import { getImageUrl } from '@/lib/util';

interface TestimonialsClientProps {
  testimonials: any[];
}

export default function TestimonialsClient({ testimonials }: TestimonialsClientProps) {
  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  if (!testimonials || testimonials.length === 0) return null;

  const validIndex = currentTestimonial < testimonials.length ? currentTestimonial : 0;
  const currentItem = testimonials[validIndex] || null;

  if (!currentItem) return null;

  const avatarSrc = currentItem?.avatar
    ? (currentItem.avatar.startsWith('/') || currentItem.avatar.startsWith('http')
      ? currentItem.avatar
      : getImageUrl(currentItem.avatar))
    : '/images/collaboration.jpg';

  return (
    <section className="py-8 md:py-12 bg-[#fcfdfe] border-t border-slate-50">
      <div className="max-w-[1280px] mx-auto px-3 lg:px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          <div className="lg:col-span-7 space-y-8 text-left">
            <div className="space-y-4">
              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#1a45d0]">What People Say</span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#071275]">
                What People Say About Us
              </h2>
            </div>

            <div className="space-y-6">
              <div className="text-xl sm:text-2xl font-black text-[#071275] leading-relaxed italic relative pl-4 border-l-4 border-[#1a45d0]">
                "{currentItem.quote}"
              </div>

              <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-lg">
                "{currentItem.content}"
              </p>

              <div className="flex items-center gap-4 pt-4">
                <div>
                  <div className="font-black text-slate-800 text-base">{currentItem.name}</div>
                  <div className="text-xs text-[#1a45d0] font-bold uppercase tracking-wider">{currentItem.title}</div>
                </div>
                <div className="w-px h-8 bg-slate-200" />
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={`${
                        i < (currentItem.rating || 5)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentTestimonial(idx)}
                    className={`w-3.5 h-3.5 rounded-full border transition-all ${
                      validIndex === idx
                        ? 'bg-[#1a45d0] border-[#1a45d0] w-6'
                        : 'bg-slate-200 border-slate-200 hover:bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-[300px] sm:w-[360px] aspect-[4/5] rounded-[48px] overflow-hidden shadow-2xl border-4 border-white transition-transform hover:scale-[1.01]">
              <Image
                src={avatarSrc}
                alt={currentItem.name || "Smiling professional user"}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
