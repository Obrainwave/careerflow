'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Briefcase, Star, Zap } from 'lucide-react';
import { formatSalary } from '@/lib/util';

interface Job {
  location: string;
  id: number;
  title: string;
  slug: string;
  company: { name: string; logo?: string } | null;
  salary_metadata: any;
}

interface Props {
  pinnedJobs: Job[];
  relatedJobs: Job[];
}

export default function MobileRelatedJobsDrawer({ pinnedJobs, relatedJobs }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  
  const handleJobClick = () => {
    setIsOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <>
      {/* Discovery Bar at top for Mobile */}
      <div className="lg:hidden mb-1">
        <button
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center justify-between px-5 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Zap size={18} className="text-yellow-400 fill-yellow-400" />
            </div>
            <div className="text-left">
              <p className="text-xs font-black uppercase tracking-widest opacity-80">Discover More</p>
              <p className="text-sm font-bold">See {pinnedJobs.length + relatedJobs.length} related jobs</p>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white/20 transition-colors">
            <span className="text-xl font-bold">→</span>
          </div>
        </button>
      </div>

      {/* Drawer Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] lg:hidden"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-x-0 bottom-0 bg-white rounded-t-[1rem] z-[70] max-h-[85vh] overflow-y-auto lg:hidden"
            >
              <div className="sticky top-0 bg-white px-6 pt-4 pb-2 border-b border-slate-200 flex items-center justify-between z-10">
                <h2 className="text-sm md:text-lg font-black text-primary uppercase tracking-tight">Explore More</h2>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1 bg-slate-100 text-slate-500 rounded-full hover:text-red-500 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="px-8 pt-4 space-y-10 pb-24">
                {/* Pinned Jobs Section */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <Star className="text-yellow-500 fill-yellow-500" size={16} />
                    <h3 className="font-black text-xs md:text-sm uppercase tracking-widest text-slate-400">Featured Jobs</h3>
                  </div>
                  <div className="space-y-2">
                    {pinnedJobs.length > 0 ? (
                      pinnedJobs.map(pj => (
                        <Link 
                          key={pj.id} 
                          href={`/jobs/${pj.slug}`}
                          onClick={handleJobClick}
                          className="block px-5 py-3 rounded-2xl border-2 border-slate-100 bg-slate-50/50"
                        >
                          <div className="flex items-center gap-4 mb-2">
                            {pj.company?.logo ? (
                              <img src={pj.company.logo} className="w-10 h-10 rounded-xl object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                {(pj.company?.name ?? 'C')[0]}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-black text-primary truncate">{pj.title}</h4>
                              <p className="text-xs text-slate-500 font-bold">{pj.company?.name}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs font-black">
                            <span className="text-blue-600 capitalize">{pj?.location || 'Remote'}</span>
                            <span className="text-slate-400">{formatSalary(pj.salary_metadata)}</span>
                          </div>
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-slate-400 italic">No featured jobs available</p>
                    )}
                  </div>
                </section>

                {/* Related Jobs Section */}
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <Briefcase className="text-blue-600" size={16} />
                    <h3 className="font-black text-xs md:text-sm uppercase tracking-widest text-slate-400">Related Jobs</h3>
                  </div>
                  <div className="space-y-3">
                    {relatedJobs.length > 0 ? (
                      relatedJobs.map(rj => (
                        <Link 
                          key={rj.id} 
                          href={`/jobs/${rj.slug}`}
                          onClick={handleJobClick}
                          className="flex items-start gap-4 p-5 rounded-2xl border-2 border-slate-50 bg-white shadow-sm"
                        >
                          {rj.company?.logo ? (
                            <img src={rj.company.logo} className="w-12 h-12 rounded-xl object-cover shadow-sm" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 font-black">
                              {(rj.company?.name ?? 'C')[0]}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="text-base font-black text-slate-900 truncate tracking-tight">{rj.title}</h4>
                            <p className="text-sm text-slate-500 font-bold">{rj.company?.name}</p>
                            <div className="mt-2 text-xs font-black text-blue-600">{rj?.location || 'Remote'}</div>
                          </div>
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-slate-400 italic">No related jobs found</p>
                    )}
                  </div>
                </section>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
