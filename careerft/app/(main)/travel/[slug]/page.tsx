import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ShareButtons from '@/app/components/ShareButtons';
import { Globe, MapPin, Wifi, DollarSign, ChevronRight, ExternalLink, ArrowLeft } from 'lucide-react';
import { LiveAdvertBanner } from '@/app/(main)/components/Cards';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8300/api';

interface Affiliate {
  id: number;
  name: string;
  type: string;
  deep_link: string;
  destination_id?: number | null;
}

interface Destination {
  id: number;
  name: string;
  slug: string;
  country: string | null;
  cost_of_living: string | null;
  internet_speed: string | null;
  description: string | null;
  excerpt: string | null;
  thumbnail: string | null;
  external_link: string | null;
  category: { id: number; name: string } | null;
  affiliates?: Affiliate[];
}

async function getDestination(slug: string): Promise<Destination | null> {
  try {
    const res = await fetch(`${API_BASE}/destinations/${slug}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dest = await getDestination(slug);

  if (!dest) {
    return { title: 'Destination Not Found | CareerFlow' };
  }

  const description = dest.description?.replace(/<[^>]*>/g, '').substring(0, 160) ?? `Explore remote work opportunities in ${dest.name}, ${dest.country}.`;

  return {
    title: `${dest.name}, ${dest.country ?? 'Global Hub'} | CareerFlow Travel`,
    description,
    openGraph: {
      title: `${dest.name} — Digital Nomad Guide`,
      description,
      images: dest.thumbnail ? [dest.thumbnail] : [],
    },
  };
}

export default async function DestinationDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dest = await getDestination(slug);

  if (!dest) notFound();

  const heroImage = dest.thumbnail || `https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=1600&sig=${dest.id}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 pb-24">
      {/* Breadcrumb & Back */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
          <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
          <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
          <Link href="/travel" className="hover:text-secondary transition-colors">Travel</Link>
          <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
          <span className="text-slate-600">{dest.name}</span>
        </div>
        <Link 
          href="/travel" 
          className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-secondary transition-colors"
        >
          <ArrowLeft size={14} /> Back to Destinations
        </Link>
      </div>

      {/* Hero Section */}
      <div className="relative h-[400px] md:h-[500px] rounded-[2.5rem] overflow-hidden shadow-2xl group">
        <img 
          src={heroImage} 
          alt={dest.name} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-8 md:p-12 space-y-4">
          <div className="flex items-center gap-3">
             {dest.category && (
               <span className="px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest border border-white/10">
                 {dest.category.name}
               </span>
             )}
             <span className="px-3 py-1.5 rounded-full bg-secondary/80 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest border border-white/10">
               Digital Nomad Guide
             </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
            {dest.name}
          </h1>
          <div className="flex items-center gap-2 text-white/80 font-bold">
            <MapPin size={18} className="text-secondary" />
            <span className="text-lg md:text-xl">{dest.country ?? 'Global Hub'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left: Info & Description */}
        <div className="lg:col-span-2 space-y-12">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                <Wifi size={20} />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Internet Speed</span>
              <span className="text-lg font-bold text-slate-800">{dest.internet_speed ?? 'Unknown'}</span>
            </div>
            
            <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
                <DollarSign size={20} />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cost of Living</span>
              <span className="text-lg font-bold text-slate-800">{dest.cost_of_living ?? 'Variable'}</span>
            </div>

            <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group col-span-2 sm:col-span-1">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                <Globe size={20} />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Timezone</span>
              <span className="text-lg font-bold text-slate-800">Local Time</span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-6">
            <h2 className="text-2xl font-black text-[#071275]">Overview</h2>
            <div 
              className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-lg"
              dangerouslySetInnerHTML={{ __html: dest.description ?? 'No description available for this destination yet.' }}
            />
            <ShareButtons title={dest.name} type="travel" />
          </div>

          {/* In-Travel Details Banner Placement */}
          <div className="pt-6 border-t border-slate-100">
            <LiveAdvertBanner placement="intravel-details" fallbackSlot="intravel-details" />
          </div>
        </div>

        {/* Right: Affiliates & Actions */}
        <div className="space-y-8">
          <div className="sticky top-24 space-y-8">
            {/* Affiliate Card */}
            <div className="rounded-[2rem] p-8 border border-slate-100 bg-white shadow-xl space-y-6">
              <h3 className="text-xl font-black text-[#071275]">Travel Essentials</h3>
              <p className="text-sm text-slate-400 font-medium">Curated services to help you settle in {dest.name} quickly.</p>
              
              <div className="space-y-3">
                {dest.external_link && (
                  <a 
                    href={dest.external_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 rounded-2xl bg-secondary text-white hover:bg-secondary/90 transition-all group mb-4 shadow-lg shadow-secondary/20"
                  >
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black uppercase tracking-widest opacity-80">
                        Official Resource
                      </span>
                      <span className="text-sm font-bold">Visit Website</span>
                    </div>
                    <ExternalLink size={18} />
                  </a>
                )}

                {dest.affiliates && dest.affiliates.length > 0 ? (
                  dest.affiliates.map((aff) => (
                    <a 
                      key={aff.id}
                      href={aff.deep_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-secondary hover:text-white transition-all group"
                    >
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black uppercase tracking-widest opacity-50 group-hover:opacity-80">
                          {aff.type}
                        </span>
                        <span className="text-sm font-bold">{aff.name}</span>
                      </div>
                      <ExternalLink size={18} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  ))
                ) : (
                  <div className="p-6 rounded-2xl border-2 border-dashed border-slate-100 text-center">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">More coming soon</p>
                  </div>
                )}
              </div>

              <button className="w-full py-4 rounded-2xl bg-[#071275] text-white font-bold transition-all hover:bg-secondary shadow-lg shadow-[#071275]/10">
                Book Full Package
              </button>
            </div>

            {/* Support Card */}
            <div className="rounded-[2rem] p-8 bg-slate-900 text-white space-y-4">
              <h4 className="text-lg font-bold">Need help?</h4>
              <p className="text-sm text-white/60 leading-relaxed">
                Our team can help you find accommodation and coworking spaces in {dest.name}.
              </p>
              <button className="text-secondary font-black text-xs uppercase tracking-widest hover:underline">
                Contact Support →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
