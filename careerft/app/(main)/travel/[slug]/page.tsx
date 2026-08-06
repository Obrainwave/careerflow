import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ShareButtons from '@/app/components/ShareButtons';
import TravelTelemetry from '../components/TravelTelemetry';
import { Globe, MapPin, Wifi, DollarSign, ChevronRight, ChevronLeft, ExternalLink, ArrowLeft, Link as LinkIcon } from 'lucide-react';
import { FaFacebook, FaLinkedin, FaXTwitter, FaWhatsapp, FaReddit, FaInstagram, FaQuora, FaMedium, FaTiktok, FaPinterest } from "react-icons/fa6";
import { LiveAdvertBanner } from '@/app/(main)/components/Cards';
import Image from 'next/image';
import { getImageUrl } from '@/lib/util';
import { TravelDetailAdSlotInFeed } from './TravelDetailAdSlots';
import AdSlot from '../../components/AdSlot';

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
  author?: {
    id: number;
    name: string;
    title?: string | null;
    specialty?: string | null;
    image?: string | null;
    avatar?: string | null;
    slug?: string;
    about?: string | null;
    website?: string | null;
    social_media?: Array<{ platform: string; url: string }>;
  } | null;
  tags?: string[] | null;
  sources?: { name: string; url: string }[] | null;
  affiliates?: Affiliate[];
}

async function getDestination(slug: string): Promise<Destination | null> {
  try {
    const res = await fetch(`${API_BASE}/destinations/${slug}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function getAdjacentDestinations(slug: string): Promise<{ previous: Destination | null; next: Destination | null }> {
  try {
    const res = await fetch(`${API_BASE}/destinations/${slug}/adjacent`);
    if (!res.ok) return { previous: null, next: null };
    return await res.json();
  } catch {
    return { previous: null, next: null };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dest = await getDestination(slug);

  if (!dest) {
    return { title: 'Destination Not Found | CareerFlow' };
  }

  const cleanDescription = dest.description?.replace(/<[^>]*>/g, '').substring(0, 160) ?? `Explore remote work opportunities in ${dest.name}, ${dest.country}.`;
  const ogImage = dest.thumbnail || `https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=1200`;

  return {
    title: `${dest.name}, ${dest.country ?? 'Global Hub'} | CareerFlow Travel`,
    description: cleanDescription,
    openGraph: {
      title: `${dest.name} — Digital Nomad Guide | CareerFlow`,
      description: cleanDescription,
      type: 'article',
      url: `https://zuqolab.com/travel/${dest.slug}`,
      siteName: 'CareerFlow',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${dest.name} - Digital Nomad Destination`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${dest.name} — Digital Nomad Guide`,
      description: cleanDescription,
      images: [ogImage],
    },
  };
}

export default async function DestinationDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [dest, adjacentDests] = await Promise.all([
    getDestination(slug),
    getAdjacentDestinations(slug)
  ]);

  if (!dest) notFound();

  const heroImage = dest.thumbnail || `https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=1600&sig=${dest.id}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-0 space-y-8">
      <TravelTelemetry slug={slug} />
      <TravelDetailAdSlotInFeed />
      {/* Breadcrumb & Back */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
          <Link href="/" className="hover:text-secondary transition-colors">Home</Link>
          <ChevronRight size={10} strokeWidth={3} className="text-slate-300" />
          <Link href="/travel" className="hover:text-secondary transition-colors">Travel</Link>
          <ChevronRight size={10} strokeWidth={3} className="text-slate-300 hidden md:block" />
          <span className="text-secondary hidden md:block">{dest.category?.name}</span>
        </div>
        <Link
          href="/travel"
          className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-secondary transition-colors"
        >
          <ArrowLeft size={14} />
          <span className="hidden md:block">Back to Destinations</span>
          <span className="block md:hidden">Back to Travels</span>
        </Link>
      </div>
      {/* Hero Section */}
      <div className="relative h-[400px] md:h-[500px] rounded-[2rem] overflow-hidden shadow-2xl group">
        <img
          src={getImageUrl(heroImage)}
          alt={dest.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-8 md:p-12 space-y-4">
          <div className="flex items-center gap-3">
            {dest.category && (
              <span className="px-3 py-1.5 rounded-full bg-secondary/80 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest border border-white/10">
                {dest.category.name}
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-5xl font-black text-white tracking-tight leading-[1.1]">
            {dest.name}
          </h1>
          <div className="flex items-center gap-2 text-white/80 font-bold">
            <MapPin size={18} className="text-secondary" />
            <span className="text-lg md:text-xl">{dest.country ?? 'Global Hub'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Info & Description */}
        <div className="lg:col-span-2 space-y-8">

          {/* Stats Grid */}
          {(dest.internet_speed || dest.cost_of_living) && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {dest.internet_speed && (
                <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                    <Wifi size={20} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Internet Speed</span>
                  <span className="text-lg font-bold text-slate-800">{dest.internet_speed ?? 'Unknown'}</span>
                </div>
              )}
              {dest.cost_of_living && (
                <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
                    <DollarSign size={20} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cost of Living</span>
                  <span className="text-lg font-bold text-slate-800">{dest.cost_of_living ?? 'Variable'}</span>
                </div>
              )}
              {dest.country && (
                <div className="p-6 rounded-3xl border bg-white shadow-sm flex flex-col gap-2 border-slate-100 hover:border-secondary/20 transition-colors group col-span-2 sm:col-span-1">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
                    <Globe size={20} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Timezone</span>
                  <span className="text-lg font-bold text-slate-800">Local Time</span>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="space-y-6">
            <div
              className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-lg"
              dangerouslySetInnerHTML={{ __html: dest.description ?? 'No description available for this destination yet.' }}
            />

            {/* Tags */}
            {dest.tags && dest.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {dest.tags.map((tag, idx) => (
                  <span key={idx} className="px-3 py-1.5 rounded-2xl bg-blue-100 text-blue-600 text-[10px] font-black uppercase tracking-widest hover:bg-blue-200 transition-colors cursor-default">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            {/* Sources */}
            {dest.sources && dest.sources.length > 0 && (
              <div className="space-y-4 pt-8 border-t border-slate-100">
                <h3 className="text-lg font-black text-primary tracking-tight">Official Resources</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {dest.sources.map((source, idx) => (
                    <a
                      key={idx}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 hover:border-blue-100 transition-all group border border-slate-100"
                    >
                      <span className="text-sm font-bold text-slate-700 group-hover:text-blue-700 transition-colors line-clamp-1 pr-4">{source.name}</span>
                      <ExternalLink size={16} className="text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4">
              <ShareButtons title={dest.name} type="travel" image={dest.thumbnail ?? undefined} />
            </div>
          </div>

          {/* About Author Card */}
          {dest.author && (
            <div className="mt-12">
              <h2 className="text-2xl md:text-3xl font-bold text-[#071275] mb-4 w-full">The Author</h2>
              <div className="px-4 py-6 rounded-[1.5rem] bg-slate-50 border border-slate-100 flex flex-col sm:flex-row gap-6 items-center md:items-start">

                {dest.author.avatar || dest.author.image ? (
                  <div className="relative w-20 h-20 shrink-0 shadow-md rounded-2xl overflow-hidden">
                    <Image src={getImageUrl(dest.author.avatar || dest.author.image || null)} alt={dest.author.name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 font-bold text-2xl uppercase shrink-0 shadow-sm">
                    {dest.author.name[0]}
                  </div>
                )}
                <div className="flex-1 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2">
                    <div>
                      <h3 className="text-xl font-black text-slate-900 text-center md:text-left">{dest.author.name}</h3>
                      {(dest.author.title || dest.author.specialty) && (
                        <p className="text-sm font-bold text-slate-500 text-center md:text-left">
                          {dest.author.title} {dest.author.title && dest.author.specialty ? ' • ' : ''} {dest.author.specialty}
                        </p>
                      )}
                    </div>
                    {(dest.author.website || (dest.author.social_media && dest.author.social_media.length > 0)) && (
                      <div className="flex items-center justify-center md:justify-end flex-wrap gap-2 mt-4 sm:mt-0">
                        {dest.author.website && (
                          <a href={dest.author.website} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-secondary hover:border-secondary transition-all" title="Website">
                            <Globe size={16} />
                          </a>
                        )}
                        {dest.author.social_media?.map((social: any, idx: number) => {
                          const plat = social.platform.toLowerCase();
                          let Icon: React.ElementType = LinkIcon;
                          if (plat.includes('linkedin')) Icon = FaLinkedin;
                          else if (plat.includes('twitter') || plat.includes('x')) Icon = FaXTwitter;
                          else if (plat.includes('facebook')) Icon = FaFacebook;
                          else if (plat.includes('instagram')) Icon = FaInstagram;
                          else if (plat.includes('reddit')) Icon = FaReddit;
                          else if (plat.includes('quora')) Icon = FaQuora;
                          else if (plat.includes('medium')) Icon = FaMedium;
                          else if (plat.includes('tiktok')) Icon = FaTiktok;
                          else if (plat.includes('pinterest')) Icon = FaPinterest;

                          return (
                            <a key={idx} href={social.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-secondary hover:border-secondary transition-all" title={social.platform}>
                              <Icon size={16} />
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {dest.author.about && (
                    <p className="text-slate-600 text-sm leading-relaxed font-medium mt-3 text-center md:text-left">
                      {dest.author.about}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* In-Travel Details Banner Placement */}
          <div className="pt-6 border-t border-slate-100">
            <LiveAdvertBanner placement="intravel-details" fallbackSlot="intravel-details" />
          </div>

          {/* Previous / Next Navigation */}
          {(adjacentDests.previous || adjacentDests.next) && (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Previous */}
              {adjacentDests.previous ? (
                <Link
                  href={`/travel/${adjacentDests.previous.slug}`}
                  className="group flex flex-col gap-2 p-5 rounded-2xl border border-slate-100 bg-slate-50 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-200 shadow-sm"
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-secondary transition-colors">
                    <ChevronLeft size={13} />
                    Previous
                  </span>
                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-secondary transition-colors line-clamp-2">
                    {adjacentDests.previous.name}
                  </p>
                  {adjacentDests.previous.category?.name && (
                    <span className="text-[10px] font-semibold text-slate-400">{adjacentDests.previous.category.name}</span>
                  )}
                </Link>
              ) : (
                <div />
              )}

              {/* Next */}
              {adjacentDests.next ? (
                <Link
                  href={`/travel/${adjacentDests.next.slug}`}
                  className="group flex flex-col gap-2 p-5 rounded-2xl border border-slate-100 bg-slate-50 hover:border-secondary/40 hover:bg-secondary/5 transition-all duration-200 shadow-sm sm:items-end text-left sm:text-right"
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-secondary transition-colors sm:flex-row-reverse">
                    <ChevronRight size={13} />
                    Next
                  </span>
                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-secondary transition-colors line-clamp-2">
                    {adjacentDests.next.name}
                  </p>
                  {adjacentDests.next.category?.name && (
                    <span className="text-[10px] font-semibold text-slate-400">{adjacentDests.next.category.name}</span>
                  )}
                </Link>
              ) : (
                <div />
              )}
            </div>
          )}
        </div>

        {/* Right: Affiliates & Actions */}
        <div className="space-y-8">
          <div className="sticky top-24 space-y-4">
            {/* Affiliate Card */}
            <div className="rounded-2xl px-8 py-6 border border-slate-100 bg-white shadow-xl space-y-2">
              <h3 className="text-xl font-black text-[#071275]">Travel Essentials</h3>
              <p className="text-sm text-slate-500 font-medium">Curated services to help you settle in {dest.name} quickly.</p>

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
                  <div className="px-6 py-3 mt-2 rounded-xl border-2 border-dashed border-slate-200 text-center">
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">More coming soon</p>
                  </div>
                )}
              </div>

            </div>

            {/* Support Card */}
            <div className="rounded-2xl p-8 bg-primary text-white space-y-4">
              <h4 className="text-lg font-bold">Need help?</h4>
              <p className="text-sm text-white/60 leading-relaxed">
                Our team can help you find accommodation and coworking spaces in {dest.name}.
              </p>
              <Link href="/contact" className="text-white font-black text-xs uppercase tracking-widest hover:underline">
                Contact Support →
              </Link>
            </div>
          </div>
        </div>
      </div>
      <AdSlot page="travel_details" position="above_footer" />
    </div>
  );
}
