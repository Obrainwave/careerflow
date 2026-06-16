'use client';

import { MoreHorizontal, MapPin, Clock, Wifi, DollarSign, ExternalLink, Globe, FileText, Briefcase, PlusCircle, Sparkles, Zap, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import AdvertModal from './AdvertModal';
import AdminAdvertModal from './AdminAdvertModal';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import React from 'react';
import { truncateWords } from '@/lib/util';
import { jobBoardApi } from '@/lib/api';

interface JobCardProps {
  title: string;
  company: string;
  logo?: string;
  location: string;
  type?: string;
  salary: string;
  postedAt: string;
  tags?: string[];
  slug?: string;
  isPromoted?: boolean;
  isFeatured?: boolean;
  promotionPackageName?: string;
}

const getImageUrl = (path: string | null) => {
  if (!path) return '';
  if (path.startsWith('http://')) return path.replace('http://', 'https://');
  if (path.startsWith('https://')) return path;
  const rawHost = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:8300';
  const host = rawHost.replace('http://', 'https://');
  if (path.startsWith('/storage')) return `${host}${path}`;
  return `${host}/storage/${path}`;
};

export function JobCard({ title, company, logo, location, type, salary, postedAt, tags, slug, isPromoted, isFeatured, promotionPackageName }: JobCardProps) {
  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl p-5 md:p-6 border shadow-sm group hover:shadow-xl transition-all cursor-pointer bg-white flex flex-col md:flex-row items-start md:items-center gap-5 md:gap-6 relative overflow-hidden ${isFeatured
        ? 'border-amber-300 hover:shadow-amber-100/60 ring-1 ring-amber-200'
        : isPromoted
          ? 'border-blue-200 hover:shadow-blue-100/60 ring-1 ring-blue-100'
          : 'hover:shadow-slate-200/50'
        }`}
      style={isFeatured || isPromoted ? {} : { borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
    >
      {/* Featured left-edge accent */}
      {isFeatured && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-orange-400 to-amber-400 rounded-l-2xl" />
      )}
      {isPromoted && !isFeatured && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-400 to-blue-600 rounded-l-2xl" />
      )}

      {/* Promotion badge — top right corner */}
      {isFeatured && (
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-700">
          <Sparkles size={10} className="fill-amber-500" />
          <span className="text-[9px] font-black uppercase tracking-widest">Featured</span>
        </div>
      )}
      {isPromoted && !isFeatured && (
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-blue-600">
          <Zap size={10} className="fill-blue-500" />
          <span className="text-[9px] font-black uppercase tracking-widest">Sponsored</span>
        </div>
      )}

      {/* Logo & Basic Info Row (Mobile Optimization) */}
      <div className="flex items-start gap-4 w-full md:w-auto">
        <div className={`w-10 h-10 md:w-14 md:h-14 rounded-xl flex items-center justify-center shrink-0 border overflow-hidden shadow-sm ${isFeatured ? 'bg-amber-50 border-amber-100' : 'bg-blue-50 border-blue-100'
          }`}>
          {logo ? (
            <img src={getImageUrl(logo)} alt={company} className="w-full h-full object-cover" />
          ) : (
            <Briefcase size={20} className={`md:w-6 md:h-6 ${isFeatured ? 'text-amber-300' : 'text-blue-600'}`} />
          )}
        </div>

        {/* Mobile-only Title/Company (Hidden on desktop as it's in the main content area) */}
        <div className="flex-1 md:hidden">
          <h3 className="text-base font-black tracking-tight text-[#071275] line-clamp-1 mb-0.5 group-hover:text-secondary transition-colors">{title}</h3>
          <p className="text-xs font-bold text-slate-500">{company}</p>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 min-w-0 w-full">
        {/* Tags - Desktop and refined Mobile */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {tags?.slice(0, 3).map(tag => (
            <span key={tag} className="px-2 py-0.5 rounded-md text-[8px] md:text-[9px] font-black uppercase tracking-widest bg-slate-50 text-slate-500 border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-100 transition-colors">
              {tag}
            </span>
          ))}
          {isFeatured && promotionPackageName && (
            <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-100">
              {promotionPackageName}
            </span>
          )}
        </div>

        {/* Desktop Title/Company */}
        <div className="hidden md:block">
          <h3 className="text-xl font-black tracking-tight text-[#071275] group-hover:text-secondary transition-colors mb-1">{title}</h3>
          <p className="text-sm font-bold text-slate-500 mb-4">{company}</p>
        </div>

        {/* Metadata Grid */}
        <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-[11px] md:text-xs font-bold text-slate-400">
          <div className="flex items-center gap-1.5 bg-slate-50 md:bg-transparent px-2 py-1 md:p-0 rounded-lg">
            <MapPin size={12} className="text-slate-300 md:w-3.5 md:h-3.5" />
            <span className="truncate max-w-[120px] md:max-w-none">{location}</span>
          </div>
          {type && (
            <div className="flex items-center gap-1.5 bg-slate-50 md:bg-transparent px-2 py-1 md:p-0 rounded-lg">
              <Clock size={12} className="text-slate-300 md:w-3.5 md:h-3.5" />
              <span>{type}</span>
            </div>
          )}
          {/* Mobile-only Salary (Hidden on desktop as it's on the right) */}
          <div className={`flex md:hidden items-center gap-1.5 ${salary === 'Salary not listed' ? 'bg-yellow-50 text-yellow-600' : 'bg-emerald-50 text-emerald-500'} px-2 py-1 rounded-lg ml-auto`}>
            <DollarSign size={12} />
            <span>{salary}</span>
          </div>
        </div>
      </div>

      {/* Desktop-only Right Side: Salary & Time */}
      <div className="hidden md:flex flex-col items-end gap-2 shrink-0">
        <span className={`text-lg font-black px-4 py-1 rounded-xl ${isFeatured ? 'text-amber-700 bg-amber-50' : 'text-emerald-600 bg-emerald-50'
          }`}>{salary}</span>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{postedAt}</span>
      </div>
    </motion.div>
  );

  if (slug) {
    return <Link href={`/jobs/${slug}`} className="block">{inner}</Link>;
  }

  return inner;
}

interface BlogCardProps {
  title: string;
  category: React.ReactNode;
  readTime: string;
  date?: string;
  excerpt: string;
  image: string;
  slug?: string;
  tags?: string[];
  author?: {
    name: string;
    avatar?: string;
    title?: string;
  };
  author_name?: string;
}

export function BlogCard({ title, category, readTime, date, excerpt, image, slug, tags, author, author_name }: BlogCardProps) {
  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[1rem] border shadow-sm group hover:shadow-2xl hover:shadow-slate-200/50 transition-all overflow-hidden flex flex-col md:flex-row cursor-pointer bg-white md:max-h-[200px]"
      style={{ borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
    >
      <div className="w-full md:w-64 h-48 md:h-auto shrink-0 overflow-hidden relative">
        <img src={image} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-out" />
        {/* Mobile Category Overlay */}
        <div className="absolute top-4 left-4 md:hidden">
          <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-white/90 backdrop-blur-md text-blue-600 shadow-sm border border-white">
            {category}
          </span>
        </div>
      </div>

      <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
        <div className="hidden md:flex flex-wrap items-center gap-2 mb-3">
          <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-blue-50 text-blue-600">
            {category}
          </span>
          {tags && tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-2.5 py-1 rounded-lg text-[9px] font-bold bg-slate-50 text-slate-500 border border-slate-100 hover:bg-blue-50/50 hover:text-blue-500 transition-all">
              #{tag}
            </span>
          ))}
        </div>

        <h3 className="text-base md:text-xl font-black tracking-tight leading-tight mb-2 md:mb-3 group-hover:text-secondary transition-colors text-primary">{title}</h3>

        <p className="text-xs md:text-sm line-clamp-2 leading-relaxed text-slate-500 font-medium mb-4 md:mb-6">
          {excerpt}
        </p>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-auto">
          <div className="flex items-center gap-3">
            {author?.avatar ? (
              <img src={getImageUrl(author.avatar)} alt={author.name} className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs uppercase">
                {(author?.name || author_name || 'A')[0]}
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-700">{author?.name || author_name || 'Editorial Team'}</span>
              <span className="text-[10px] text-slate-400 font-medium">{author?.title || 'Author'}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-1.5">
              <Clock size={14} className="text-slate-300" />
              {date ? `${date} • ` : ''}{readTime} m
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (slug) {
    return <Link href={`/blog/${slug}`} className="block">{inner}</Link>;
  }

  return inner;
}

interface DestinationCardProps {
  name: string;
  country: string;
  costOfLiving: string;
  internetSpeed: string;
  image: string;
  description: string;
  excerpt?: string | null;
  category?: string;
  slug?: string;
  externalLink?: string | null;
}

export function DestinationCard({ name, country, costOfLiving, internetSpeed, image, description, excerpt, category, slug, externalLink }: DestinationCardProps) {
  const router = useRouter();

  const handleCardClick = () => {
    if (slug) {
      router.push(`/travel/${slug}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      onClick={handleCardClick}
      className="rounded-[1rem] border shadow-sm group hover:shadow-2xl transition-all overflow-hidden flex flex-col cursor-pointer relative"
      style={{ background: 'var(--admin-card-bg)', borderColor: 'color-mix(in srgb, var(--primary) 5%, transparent)' }}
    >
      <div className="h-64 overflow-hidden relative">
        <img src={getImageUrl(image)} alt={name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-out" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-6 left-8 text-white">
          {category && (
            <span className="inline-block px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-white/20 backdrop-blur-md border border-white/30 text-white mb-2">
              {category}
            </span>
          )}
          <div className="flex items-center gap-2 mb-1">
            <Globe size={16} className="text-blue-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-100">{country}</span>
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-none">{name}</h3>
        </div>
        {(costOfLiving || internetSpeed) && (
          <div className="absolute top-6 right-6 flex flex-col gap-2">
            {costOfLiving && (
              <div className="bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/30 text-white text-[10px] font-bold flex items-center gap-1.5">
                <DollarSign size={12} /> {costOfLiving}
              </div>
            )}
            {internetSpeed && (
              <div className="bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/30 text-white text-[10px] font-bold flex items-center gap-1.5">
                <Wifi size={12} /> {internetSpeed}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-8 space-y-6">
        <p className="text-md md:text-lg leading-relaxed text-slate-600">
          {truncateWords(excerpt ?? '', 30) || truncateWords(description?.replace(/<[^>]*>?/gm, '') ?? '', 30)}
        </p>

        {externalLink && (
          <a
            href={externalLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between p-4 rounded-2xl transition-all group/ext border"
            style={{
              background: 'color-mix(in srgb, var(--secondary) 10%, transparent)',
              color: 'var(--secondary)',
              borderColor: 'color-mix(in srgb, var(--secondary) 20%, transparent)'
            }}
          >
            <div className="flex flex-col">
              <span className="text-[9px] font-black uppercase tracking-widest opacity-60 group-hover/ext:opacity-100">Official Resource</span>
              <span className="text-sm font-black">Visit Official Site</span>
            </div>
            <ExternalLink size={18} className="transition-transform group-hover/ext:translate-x-1" />
          </a>
        )}
      </div>
    </motion.div>
  );
}

interface TravelCardProps {
  title: string;
  category: React.ReactNode;
  image: string;
  slug?: string;
  externalLink?: string | null;
}

export function TravelCard({ title, category, image, slug, externalLink }: TravelCardProps) {
  const inner = (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group cursor-pointer"
    >
      <div className="aspect-[16/10] overflow-hidden rounded-2xl mb-4 shadow-sm border border-slate-100">
        <img src={getImageUrl(image)} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
      </div>
      <div className="space-y-2">
        <span className="inline-block px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-pink-50 text-pink-600">
          {category}
        </span>
        <h3 className="text-xl font-black leading-tight text-[#071275] group-hover:text-secondary transition-colors line-clamp-2">
          {title}
        </h3>
        {externalLink && (
          <a
            href={externalLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between p-3 rounded-xl transition-all border mt-3"
            style={{
              background: 'color-mix(in srgb, var(--secondary) 8%, transparent)',
              color: 'var(--secondary)',
              borderColor: 'color-mix(in srgb, var(--secondary) 15%, transparent)'
            }}
          >
            <span className="text-[10px] font-black uppercase tracking-widest">Official Guide</span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </motion.div>
  );

  if (slug) {
    return <Link href={`/travel/${slug}`} className="block">{inner}</Link>;
  }

  return inner;
}

// LiveAdvertBanner — fetches an active booked creative for the given placement.
// Falls back to the AdUnit house-ad if no active booking is found.
export function LiveAdvertBanner({ placement, fallbackSlot }: { placement: string; fallbackSlot?: string }) {
  const [advert, setAdvert] = React.useState<any>(null);
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    jobBoardApi.getActiveAdvert(placement)
      .then((data) => setAdvert(data))
      .catch(() => setAdvert(null))
      .finally(() => setChecked(true));
  }, [placement]);

  if (!checked) return null;

  if (advert && advert.is_active === false) {
    return null;
  }

  if (advert && advert.media_file) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl overflow-hidden border border-slate-100 shadow-sm group relative"
      >
        <a
          href={advert.media_url || '#'}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block"
        >
          <img
            src={getImageUrl(advert.media_file)}
            alt={advert.advertiser_name || 'Sponsored'}
            className="w-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
            style={{ maxHeight: 280 }}
          />
        </a>
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-sm">
          <span className="text-[8px] font-black uppercase tracking-widest text-white/70">Sponsored</span>
        </div>
      </motion.div>
    );
  }

  // Fallback to house ad — pass placement so modal knows which slot
  return <AdUnit slot={fallbackSlot || placement} />;
}

export function AdUnit({ slot = 'default' }: { slot?: string }) {
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isAdmin, setIsAdmin] = React.useState(false);

  React.useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.role === 'admin' || parsed?.role === 'superadmin') {
          setIsAdmin(true);
        }
      } catch (e) { }
    }
  }, []);

  return (
    <>
      <div
        onClick={() => setIsModalOpen(true)}
        className="rounded-[1rem] border border-dashed flex flex-col items-center justify-center relative overflow-hidden group min-h-[350px] cursor-pointer hover:bg-slate-50 hover:border-blue-200 transition-all"
        style={{
          background: 'color-mix(in srgb, var(--primary) 2%, transparent)',
          borderColor: 'color-mix(in srgb, var(--primary) 10%, transparent)',
        }}
      >
        <div className="py-8 flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm text-slate-300 group-hover:text-blue-500 transition-colors">
            <PlusCircle size={24} />
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-blue-600 transition-colors">Place Advert Here</p>
            <p className="text-[9px] font-bold text-slate-300 mt-1">Click to Book This Slot</p>
          </div>
        </div>
      </div>

      {/* Pass the slot placement so AdvertModal can look up real pricing + dimensions */}
      {isAdmin ? (
        <AdminAdvertModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          slotPlacement={slot}
        />
      ) : (
        <AdvertModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          slotPlacement={slot}
        />
      )}
    </>
  );
}
