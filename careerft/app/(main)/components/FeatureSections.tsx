'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plane, FileText, ChevronRight, MapPin, Globe } from 'lucide-react';
import { jobBoardApi } from '@/lib/api';


export function DestinationSection() {
  const [destinations, setDestinations] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchDestinations = async () => {
      try {
        const res = await jobBoardApi.getDestinations({ per_page: 4 });
        // Standardize the response structure
        const data = res.data || res;
        setDestinations(data.slice(0, 4));
      } catch (err) {
        console.error('Failed to fetch destinations:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDestinations();
  }, []);

  const placeholders = [
    { name: 'Study in Canada', country: 'Complete Guide', img: 'https://images.unsplash.com/photo-1517090504586-fde19ea6066f?q=80&w=600&auto=format&fit=crop' },
    { name: 'Work in Australia', country: 'Visa & Requirements', img: 'https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?q=80&w=600&auto=format&fit=crop' },
    { name: 'Visit Dubai', country: 'Travel Guide', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=600&auto=format&fit=crop' },
    { name: 'Study in UK', country: 'Universities & Visa', img: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=600&auto=format&fit=crop' },
  ];

  const displayData = !loading && destinations.length > 0 ? destinations : placeholders;

  if (!loading && destinations.length === 0 && placeholders.length === 0) return null;


  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-[2.5rem] bg-white border border-slate-100 shadow-xl shadow-slate-100/50 p-8 md:p-12 overflow-hidden relative group mb-6"
    >
      <div className="flex flex-col lg:flex-row gap-12 items-center">
        <div className="flex-1 max-w-sm space-y-6">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 leading-tight">Explore Top <br/>Destinations</h2>
          <p className="text-slate-500 font-medium leading-relaxed">
            Find travel guides, visa tips, and study abroad opportunities around the world.
          </p>
          <Link 
            href="/travel" 
            className="inline-flex items-center gap-2 px-8 py-4 bg-secondary text-white font-bold rounded-2xl shadow-lg shadow-blue-200 hover:scale-105 active:scale-95 transition-all group/btn"
          >
            <span>Explore Travel</span>
            <Plane size={18} className="group-hover/btn:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="flex-1 w-full flex flex-nowrap gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
          {loading ? (
             [...Array(4)].map((_, i) => (
              <div key={i} className="min-w-[160px] md:min-w-[200px] aspect-[3/4] rounded-3xl bg-slate-50 animate-pulse snap-start" />
            ))
          ) : (
            displayData.map((dest, i) => (
              <Link 
                href={dest.slug ? `/travel/${dest.slug}` : `/travel?search=${dest.name}`}
                key={dest.id || i} 
                className="relative min-w-[160px] md:min-w-[200px] aspect-[3/4] rounded-3xl overflow-hidden group/card cursor-pointer shadow-md hover:shadow-xl transition-all snap-start"
              >
                <img 
                  src={dest.thumbnail || dest.img || `https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&q=80&w=600&sig=${dest.id || i}`} 
                  alt={dest.name} 
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/card:scale-110" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[11px] font-black uppercase tracking-widest text-white/90 mb-1">{dest.name}</p>
                  <p className="text-[9px] font-bold text-white/60 line-clamp-1">{dest.country || 'Explore Guide'}</p>
                </div>
              </Link>
            ))
          )}

        </div>
      </div>
    </motion.div>
  );
}


export function ResumeSection() {
  const [templates, setTemplates] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await jobBoardApi.getResumeTemplates();
        const data = Array.isArray(res) ? res : (res.data || []);
        setTemplates(data);
      } catch (err) {
        console.error('Failed to fetch resume templates:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplates();
  }, []);

  const placeholders = [
    { name: 'Modern Professional', thumbnail: null },
    { name: 'Creative Designer', thumbnail: null },
    { name: 'Clean Executive', thumbnail: null },
    { name: 'Minimalist', thumbnail: null },
  ];

  const displayData = templates.length > 0 ? templates : placeholders;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-[2.5rem] bg-gradient-to-br from-slate-50 to-white border border-slate-100 shadow-xl shadow-slate-100/50 p-8 md:p-12 overflow-hidden relative group mb-6"
    >
      <div className="flex flex-col lg:flex-row gap-12 items-center">
        <div className="flex-1 max-w-sm space-y-6">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 leading-tight">Create a Professional <br/>Resume in Minutes</h2>
          <p className="text-slate-500 font-medium leading-relaxed">
            Choose from beautiful templates and download your resume in PDF.
          </p>
          <Link 
            href="/resume-builder" 
            className="inline-flex items-center gap-2 px-8 py-4 bg-secondary text-white font-bold rounded-2xl shadow-lg shadow-blue-200 hover:scale-105 active:scale-95 transition-all group/btn"
          >
            <span>Build Your Resume Now</span>
            <FileText size={18} className="group-hover/btn:translate-y-[-1px] transition-transform" />
          </Link>
        </div>

        <div className="flex-1 w-full flex flex-nowrap gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
          {loading ? (
             [...Array(4)].map((_, i) => (
              <div key={i} className="min-w-[160px] md:min-w-[200px] aspect-[3/4] rounded-3xl bg-slate-50 animate-pulse snap-start" />
            ))
          ) : (
            displayData.map((template, i) => (
              <Link 
                href={`/resume-builder?template_id=${template.id}`}
                key={template.id || i} 
                className="relative min-w-[160px] md:min-w-[200px] aspect-[3/4] rounded-3xl overflow-hidden group/card cursor-pointer shadow-md hover:shadow-xl transition-all snap-start"
              >
                {template.thumbnail ? (
                   <img 
                    src={template.thumbnail} 
                    alt={template.name} 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/card:scale-110" 
                  />
                ) : (
                  <div className="absolute inset-0 bg-slate-100 flex flex-col p-4 space-y-2">
                    <div className="w-8 h-8 rounded-full bg-slate-200" />
                    <div className="w-full h-3 bg-slate-200 rounded" />
                    <div className="w-3/4 h-2 bg-slate-200/50 rounded" />
                    <div className="space-y-1 pt-2">
                      <div className="w-full h-1 bg-slate-200/50 rounded" />
                      <div className="w-full h-1 bg-slate-200/50 rounded" />
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/90 mb-1">{template.name}</p>
                  <p className="text-[8px] font-bold text-white/60 uppercase">Resume Template</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}
