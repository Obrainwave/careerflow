'use client';

import React, { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import {
  Plane,
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Wifi,
  DollarSign,
  Link as LinkIcon,
  Loader2,
  ExternalLink,
  XCircle,
  ChevronLeft,
  ChevronRight,
  BarChart2,
  CheckCircle,
  Eye,
  Users
} from 'lucide-react';
import AdminTravelDrawer from './AdminTravelDrawer';
import AdminAffiliateDrawer from './AdminAffiliateDrawer';
import TravelScraperDrawer from './ScraperDrawer';
import ScrapingStatusIndicator from '../components/ScrapingStatusIndicator';
import { Play } from 'lucide-react';
import DeleteModal from './DeleteModal';
import SocialShareModal from '../components/SocialShareModal';
import CancelScheduleModal from '../components/CancelScheduleModal';
import { Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getImageUrl } from '@/lib/util';




interface Destination {
  id: number;
  name: string;
  country: string | null;
  cost_of_living: string | null;
  internet_speed: string | null;
  is_active: boolean;
  description?: string;
  thumbnail?: string;
  category?: { name: string };
  social_posts?: any[];
  visits_count?: number;
  visits_sum_views?: number;
}

interface Affiliate {
  id: number;
  name: string;
  type: string;
  deep_link: string;
  destination?: { name: string };
  destination_id?: number;
  is_active: boolean;
  priority?: number;
}

export default function AdminTravelPage() {
  const [activeTab, setActiveTab] = useState<'destinations' | 'affiliates'>('destinations');
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>(null);

  // UI State
  const [isTravelDrawerOpen, setIsTravelDrawerOpen] = useState(false);
  const [isAffiliateDrawerOpen, setIsAffiliateDrawerOpen] = useState(false);
  const [isScraperOpen, setIsScraperOpen] = useState(false);
  const [editingDestination, setEditingDestination] = useState<Destination | null>(null);
  const [editingAffiliate, setEditingAffiliate] = useState<Affiliate | null>(null);

  // Deletion State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: number; name: string; type: 'destination' | 'affiliate' } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Social Share State
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareData, setShareData] = useState<{ id: number; text: string; image: string | null; description?: string }>({ id: 0, text: '', image: null, description: '' });

  // Cancel Schedule State
  const [cancelScheduleId, setCancelScheduleId] = useState<number | null>(null);
  const [isCancelingSchedule, setIsCancelingSchedule] = useState(false);



  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'destinations') {
        const res = await adminApi.getDestinations({ search: debouncedSearch, page });
        setDestinations(res.data || []);
        setMeta(res);
      } else {
        const res = await adminApi.getAffiliates({ page });
        setAffiliates(res.data || []);
        setMeta(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, debouncedSearch, page]);

  const confirmCancelSchedule = async () => {
    if (!cancelScheduleId) return;
    setIsCancelingSchedule(true);
    try {
      await adminApi.deleteSocialSchedule(cancelScheduleId);
      toast.success('Schedule cancelled');
      fetchData();
      setCancelScheduleId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel schedule');
    } finally {
      setIsCancelingSchedule(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      handleOpenTravelDrawer();
    }
  }, []);

  const handleOpenTravelDrawer = (dest: Destination | null = null) => {
    setEditingDestination(dest);
    setIsTravelDrawerOpen(true);
  };

  const handleOpenAffiliateDrawer = (aff: Affiliate | null = null) => {
    setEditingAffiliate(aff);
    setIsAffiliateDrawerOpen(true);
  };

  const handleOpenShareModal = (dest: Destination) => {
    setShareData({
      id: dest.id,
      text: `Check out our guide on ${dest.name}!`,
      image: dest.thumbnail || null,
      description: dest.description || ''
    });
    setIsShareModalOpen(true);
  };

  const handleDeleteClick = (id: number, name: string, type: 'destination' | 'affiliate') => {
    setItemToDelete({ id, name, type });
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      if (itemToDelete.type === 'destination') {
        await adminApi.deleteDestination(itemToDelete.id);
        toast.success('Destination deleted successfully');
      } else {
        await adminApi.deleteAffiliate(itemToDelete.id);
        toast.success('Affiliate link deleted successfully');
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete item');
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-primary">Travel & Affiliates</h1>
          <p className="text-sm mt-1 text-slate-500">Manage digital nomad hubs and promotional links.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsScraperOpen(true)}
            className="flex items-center gap-2 px-6 py-2 bg-white text-slate-600 border border-slate-200 font-bold rounded-xl shadow-sm hover:bg-slate-50 active:scale-95 transition-all"
          >
            <Play size={16} fill="currentColor" />
            <span>Scrape Hubs</span>
          </button>
          <button
            onClick={() => activeTab === 'destinations' ? handleOpenTravelDrawer() : handleOpenAffiliateDrawer()}
            className="flex items-center gap-2 px-6 py-2 bg-[var(--secondary)] text-white font-bold rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all"
          >
            <Plus size={18} />
            <span>{activeTab === 'destinations' ? 'Add Destination' : 'Add Affiliate'}</span>
          </button>
        </div>
      </div>

      <ScrapingStatusIndicator type="travel" />

      {/* Stats Cards */}
      {activeTab === 'destinations' && (() => {
        const total = meta?.stats?.total ?? destinations.length;
        const active = meta?.stats?.active ?? 0;
        const inactive = meta?.stats?.inactive ?? 0;
        const totalViews = meta?.stats?.total_views ?? 0;
        const monthViews = meta?.stats?.month_views ?? 0;
        const monthUniqueViews = meta?.stats?.month_unique_views ?? 0;

        const cards = [
          {
            label: 'Total Articles',
            value: loading ? '—' : total,
            icon: <BarChart2 size={20} />,
            gradient: 'from-blue-500 to-indigo-600',
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            sub: 'Total nomad hubs',
          },
          {
            label: 'Active',
            value: loading ? '—' : active,
            icon: <CheckCircle size={20} />,
            gradient: 'from-emerald-500 to-teal-600',
            bg: 'bg-emerald-50',
            text: 'text-emerald-600',
            border: 'border-emerald-100',
            sub: 'Available to public',
          },
          {
            label: 'Inactive',
            value: loading ? '—' : inactive,
            icon: <XCircle size={20} />,
            gradient: 'from-amber-400 to-orange-500',
            bg: 'bg-amber-50',
            text: 'text-amber-600',
            border: 'border-amber-100',
            sub: 'Maintenance mode',
          },
          {
            label: 'Total Views',
            value: loading ? '—' : totalViews.toLocaleString(),
            icon: <Eye size={20} />,
            gradient: 'from-violet-500 to-purple-600',
            bg: 'bg-violet-50',
            text: 'text-violet-600',
            border: 'border-violet-100',
            sub: `This month: ${monthViews.toLocaleString()} views (${monthUniqueViews.toLocaleString()} unique)`,
          },
        ];

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-300">
            {cards.map((card) => (
              <div
                key={card.label}
                className={`relative overflow-hidden rounded-2xl bg-white border ${card.border} shadow-sm p-5 flex flex-col gap-3 group hover:shadow-md transition-all duration-300`}
              >
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient} rounded-t-2xl`} />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {card.label}
                  </span>
                  <span className={`${card.bg} ${card.text} ${card.border} border p-2 rounded-xl group-hover:scale-110 transition-transform`}>
                    {card.icon}
                  </span>
                </div>
                <div>
                  <div className="text-3xl font-black text-slate-900 tabular-nums">
                    {card.value}
                  </div>
                  <span className="text-[12px] font-medium text-slate-400 mt-1 block">
                    {card.sub}
                  </span>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl w-fit">
        <button
          onClick={() => { setActiveTab('destinations'); setPage(1); }}
          className={`px-6 py-2 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${activeTab === 'destinations' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Destinations
        </button>
        <button
          onClick={() => { setActiveTab('affiliates'); setPage(1); }}
          className={`px-6 py-2 rounded-xl font-bold text-xs uppercase tracking-widest transition-all ${activeTab === 'affiliates' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Affiliates
        </button>
      </div>

      {/* Filters & Table Card */}
      <div className="rounded-3xl border border-gray-200 shadow-sm overflow-hidden bg-white">
        <div className="p-6 border-b border-gray-100 bg-slate-50/50">
          <div className="relative group max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-12 pl-12 pr-6 rounded-2xl outline-none font-medium text-sm transition-all border-2 border-transparent focus:border-blue-100 bg-white text-slate-900"
            />
          </div>
        </div>

        {loading ? (
          <div className="px-8 py-20 text-center bg-white rounded-b-3xl">
            <Loader2 className="animate-spin mx-auto text-blue-600 mb-4" size={32} />
            <span className="text-sm font-medium text-slate-400 text-center">Fetching data...</span>
          </div>
        ) : activeTab === 'destinations' ? (
          <div className="p-6 bg-slate-50/30">
            {destinations.length === 0 ? (
              <div className="py-20 text-center text-slate-400 font-bold italic bg-white rounded-2xl border border-dashed border-slate-200">
                No destinations found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {destinations.map((dest) => (
                  <div key={dest.id} className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all overflow-hidden flex flex-col">
                    <div className="aspect-video relative overflow-hidden bg-slate-100">
                      {dest.thumbnail ? (
                        <img src={getImageUrl(dest.thumbnail)} alt={dest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Plane size={40} />
                        </div>
                      )}
                      <div className="absolute top-4 right-4 flex gap-2">
                        <button
                          onClick={() => handleOpenShareModal(dest)}
                          className="p-2 rounded-lg bg-white/90 backdrop-blur-sm text-indigo-600 hover:text-indigo-800 shadow-sm transition-all"
                          title="Share to Social Media"
                        >
                          <Share2 size={16} />
                        </button>
                        <button
                          onClick={() => handleOpenTravelDrawer(dest)}
                          className="p-2 rounded-lg bg-white/90 backdrop-blur-sm text-slate-600 hover:text-blue-600 shadow-sm transition-all"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(dest.id, dest.name, 'destination')}
                          className="p-2 rounded-lg bg-white/90 backdrop-blur-sm text-slate-600 hover:text-red-500 shadow-sm transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="absolute bottom-4 left-4">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border backdrop-blur-md ${dest.is_active ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/30' : 'bg-slate-500/20 text-slate-100 border-slate-400/30'}`}>
                          {dest.is_active ? 'Active Hub' : 'Maintenance'}
                        </span>
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="mb-4">
                        {dest.category && (
                          <div className="mb-2">
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest bg-blue-50 text-blue-600 border border-blue-100">
                              {dest.category.name}
                            </span>
                          </div>
                        )}
                        <h3 className="font-black text-slate-900 text-lg leading-tight mb-1">{dest.name}</h3>
                        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
                          <MapPin size={12} />
                          {dest.country || 'International'}
                        </div>
                        {/* Views & Unique Views */}
                        <div className="flex items-center gap-3 mt-3 text-[10px] font-bold text-slate-500">
                          <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100/50">
                            <Eye size={12} className="text-slate-400" />
                            {dest.visits_sum_views || 0} views
                          </span>
                          <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100/50">
                            <Users size={12} className="text-slate-400" />
                            {dest.visits_count || 0} unique
                          </span>
                        </div>
                        {dest.social_posts && dest.social_posts.some((p: any) => p.status === 'pending' || p.status === 'processing') && (
                          <div className="flex items-center gap-1 mt-2">
                            <span
                              className="text-[9px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded flex items-center gap-1 cursor-help"
                              title={dest.social_posts.filter((p: any) => p.status === 'pending' || p.status === 'processing').map((p: any) => `Scheduled for ${p.platforms?.map((pl: any) => pl.platform).join(', ')} at ${new Date(p.scheduled_at || p.created_at).toLocaleString()}`).join('\n')}
                            >
                              <Share2 size={10} /> Scheduled
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const pendingPost = dest.social_posts?.find((p: any) => p.status === 'pending' || p.status === 'processing');
                                if (pendingPost) setCancelScheduleId(pendingPost.id);
                              }}
                              className="text-red-400 hover:text-red-600 transition-colors ml-0.5"
                              title="Cancel Schedule"
                            >
                              <XCircle size={10} />
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="mt-auto grid grid-cols-2 gap-3 pt-4 border-t border-gray-50">
                        <div className="flex flex-col gap-1">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cost</span>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                            <DollarSign size={12} />
                            {dest.cost_of_living || 'N/A'}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Speed</span>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
                            <Wifi size={12} />
                            {dest.internet_speed || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/30 border-b border-gray-100">
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Affiliate Link</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Assignment</th>
                  <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {affiliates.length === 0 ? (
                  <tr><td colSpan={3} className="px-8 py-20 text-center text-slate-400 font-bold italic">No affiliate links found.</td></tr>
                ) : (
                  affiliates.map((aff) => (
                    <tr key={aff.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-gray-100 shadow-sm group-hover:scale-110 transition-transform">
                            <LinkIcon size={18} className="text-indigo-500" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{aff.name}</div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5 max-w-xs truncate">{aff.deep_link}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-600 border border-gray-200">{aff.type}</span>
                          {aff.destination && (
                            <span className="text-xs font-bold text-slate-400">/ {aff.destination.name}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a href={aff.deep_link} target="_blank" rel="noopener" className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-blue-600 hover:shadow-md transition-all"><ExternalLink size={16} /></a>
                          <button
                            onClick={() => handleOpenAffiliateDrawer(aff)}
                            className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-blue-600 hover:shadow-md transition-all"
                          >
                            <Edit size={16} />
                          </button>
                          <button onClick={() => handleDeleteClick(aff.id, aff.name, 'affiliate')} className="p-2.5 rounded-xl bg-white border border-gray-100 text-slate-400 hover:text-red-500 hover:shadow-md transition-all"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="p-6 border-t border-gray-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Showing <span className="text-slate-900">{activeTab === 'destinations' ? destinations.length : affiliates.length}</span> of <span className="text-slate-900">{meta.total}</span> {activeTab}
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="flex items-center gap-1">
                {(() => {
                  const totalPages = meta.last_page;
                  const current = page;
                  const delta = 1;
                  const range = [];
                  const rangeWithDots = [];
                  let l;

                  for (let i = 1; i <= totalPages; i++) {
                    if (i === 1 || i === totalPages || (i >= current - delta && i <= current + delta)) {
                      range.push(i);
                    }
                  }

                  for (let i of range) {
                    if (l) {
                      if (i - l === 2) {
                        rangeWithDots.push(l + 1);
                      } else if (i - l !== 1) {
                        rangeWithDots.push('...');
                      }
                    }
                    rangeWithDots.push(i);
                    l = i;
                  }

                  return rangeWithDots.map((pageNumber, i) => {
                    if (pageNumber === '...') {
                      return (
                        <span key={`dots-${i}`} className="px-2 text-slate-400 font-bold">
                          ...
                        </span>
                      );
                    }
                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setPage(pageNumber as number)}
                        className={`w-10 h-10 rounded-xl font-bold text-xs transition-all ${page === pageNumber
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-white border border-gray-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  });
                })()}
              </div>
              <button
                disabled={page === meta.last_page}
                onClick={() => setPage(p => p + 1)}
                className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 disabled:opacity-50 transition-all hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AdminTravelDrawer
        isOpen={isTravelDrawerOpen}
        onClose={() => setIsTravelDrawerOpen(false)}
        onSuccess={fetchData}
        destination={editingDestination}
      />

      <AdminAffiliateDrawer
        isOpen={isAffiliateDrawerOpen}
        onClose={() => setIsAffiliateDrawerOpen(false)}
        onSuccess={fetchData}
        affiliate={editingAffiliate}
      />

      <TravelScraperDrawer
        isOpen={isScraperOpen}
        onClose={() => setIsScraperOpen(false)}
      />

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={itemToDelete?.type === 'destination' ? 'Delete Destination?' : 'Delete Affiliate?'}
        itemName={itemToDelete?.name || ''}
        loading={isDeleting}
      />

      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        onSuccess={fetchData}
        entityType="Destination"
        entityId={shareData.id}
        defaultText={shareData.text}
        defaultImage={shareData.image}
        entityDescription={shareData.description}
      />

      <CancelScheduleModal
        isOpen={cancelScheduleId !== null}
        onClose={() => setCancelScheduleId(null)}
        onConfirm={confirmCancelSchedule}
        loading={isCancelingSchedule}
      />
    </div>
  );
}
