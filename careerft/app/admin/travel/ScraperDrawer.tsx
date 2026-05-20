'use client';

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Loader2, 
  Globe, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  ChevronDown, 
  ChevronUp, 
  Terminal,
  Cpu,
  Shield,
  Zap,
  Plane
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface ScraperDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const BROWSER_AGENTS = {
  chrome: {
    label: 'Google Chrome',
    versions: ['124', '123', '122', '121'],
    template: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{version}.0.0.0 Safari/537.36'
  },
  firefox: {
    label: 'Mozilla Firefox',
    versions: ['125', '124', '123', '122'],
    template: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:{version}.0) Gecko/20100101 Firefox/{version}.0'
  },
  safari: {
    label: 'Apple Safari',
    versions: ['17.4', '17.3', '17.2', '17.1'],
    template: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/{version} Safari/605.1.15'
  },
  edge: {
    label: 'Microsoft Edge',
    versions: ['124', '123', '122', '121'],
    template: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{version}.0.0.0 Safari/537.36 Edg/{version}.0.0.0'
  },
  curl: {
    label: 'cURL / Console',
    versions: ['8.7.1', '7.81.0', '7.68.0'],
    template: 'curl/{version}'
  },
  custom: {
    label: 'Custom / Manual',
    versions: ['latest'],
    template: '{version}'
  }
};

const DEFAULT_HEADERS = {
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Cache-Control": "max-age=0",
  "Sec-Ch-Ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "cross-site",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
  "Referer": "https://www.google.com/"
};


export default function TravelScraperDrawer({ isOpen, onClose }: ScraperDrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [sources, setSources] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [customUrl, setCustomUrl] = useState('');
  
  // Advanced Options
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [browserType, setBrowserType] = useState<keyof typeof BROWSER_AGENTS>('chrome');
  const [browserVersion, setBrowserVersion] = useState('124');
  const [httpVersion, setHttpVersion] = useState('2.0');
  const [proxy, setProxy] = useState('');
  const [extraHeaders, setExtraHeaders] = useState(JSON.stringify(DEFAULT_HEADERS, null, 2));

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      fetchSources();
      setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const fetchSources = async () => {
    setFetching(true);
    try {
      const sourcesRes = await adminApi.getScrapingSources();
      // Filter for travel sources
      setSources(sourcesRes.data.filter((s: any) => s.type === 'travel'));
    } catch (err) {
      console.error('Failed to fetch sources:', err);
    } finally {
      setFetching(false);
    }
  };

  const handleToggleSource = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const generateUserAgent = () => {
    return BROWSER_AGENTS[browserType].template.replace(/{version}/g, browserVersion);
  };

  const handleRunScraper = async () => {
    if (selectedIds.length === 0 && !customUrl) {
      toast.error('Please select at least one source or enter a custom URL');
      return;
    }

    let headersObj = {};
    if (extraHeaders) {
      try {
        headersObj = JSON.parse(extraHeaders);
      } catch (e) {
        toast.error('Invalid JSON for extra headers');
        return;
      }
    }

    setLoading(true);
    try {
      await adminApi.triggerScrape({
        ids: selectedIds,
        custom_url: customUrl || undefined,
        user_agent: generateUserAgent(),
        extra_headers: Object.keys(headersObj).length > 0 ? headersObj : undefined,
        proxy: proxy || undefined,
        http_version: httpVersion,
        type: 'travel' // Specifically set the type to travel
      } as any); // Type cast as I updated backend but maybe not the TS interface in all places yet
      
      toast.success('Travel scraper triggered successfully!');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to trigger scraper');
    } finally {
      setLoading(false);
    }
  };

  if (!shouldRender) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`} 
        onClick={onClose} 
      />
      
      <div 
        className={`relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col transition-transform duration-500 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 uppercase flex items-center gap-2">
              <Plane className="text-blue-600" size={24} />
              Travel Scraper
            </h2>
            <p className="text-xs mt-1 font-bold text-slate-400 tracking-wider">HUB INGESTION ENGINE</p>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl hover:bg-slate-50 transition-colors text-slate-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          
          {/* Custom URL Input */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest px-1 text-slate-900">One-Off URL Scrape</label>
            <div className="relative">
              <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
              <input 
                type="url" 
                value={customUrl}
                onChange={e => setCustomUrl(e.target.value)}
                placeholder="https://nomadlist.com/bali"
                className="w-full h-14 pl-12 pr-5 rounded-2xl border-2 border-transparent outline-none font-bold text-sm text-slate-900 focus:border-blue-100 bg-slate-50 transition-all"
              />
            </div>
          </div>

          {/* Advanced Options Section */}
          <div className="rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <button 
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              className="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Shield size={18} className="text-secondary" />
                <span className="text-[11px] font-black uppercase tracking-widest text-slate-700">Advanced Stealth & Network</span>
              </div>
              {isAdvancedOpen ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
            </button>

            {isAdvancedOpen && (
              <div className="p-6 space-y-6 bg-white border-t border-gray-100">
                
                {/* Browser Selection */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1 text-slate-500">Browser Type</label>
                    <select 
                      value={browserType}
                      onChange={e => {
                        const type = e.target.value as keyof typeof BROWSER_AGENTS;
                        setBrowserType(type);
                        setBrowserVersion(BROWSER_AGENTS[type].versions[0]);
                      }}
                      className="w-full h-11 px-4 rounded-xl border border-gray-100 outline-none font-bold text-xs text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all"
                    >
                      {Object.entries(BROWSER_AGENTS).map(([key, data]) => (
                        <option key={key} value={key}>{data.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1 text-slate-500">
                      {browserType === 'custom' ? 'Manual User-Agent' : 'Version'}
                    </label>
                    {browserType === 'custom' ? (
                      <input 
                        type="text"
                        value={browserVersion}
                        onChange={e => setBrowserVersion(e.target.value)}
                        placeholder="Mozilla/5.0..."
                        className="w-full h-11 px-4 rounded-xl border border-gray-100 outline-none font-bold text-[10px] text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all"
                      />
                    ) : (
                      <select 
                        value={browserVersion}
                        onChange={e => setBrowserVersion(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-gray-100 outline-none font-bold text-xs text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all"
                      >
                        {BROWSER_AGENTS[browserType].versions.map(v => (
                          <option key={v} value={v}>{browserType === 'curl' ? `curl/${v}` : `v${v}`}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   {/* HTTP Version */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1 text-slate-500">HTTP Version</label>
                    <select 
                      value={httpVersion}
                      onChange={e => setHttpVersion(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl border border-gray-100 outline-none font-bold text-xs text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all"
                    >
                      <option value="2.0">HTTP/2 (Recommended)</option>
                      <option value="1.1">HTTP/1.1</option>
                    </select>
                  </div>
                  {/* Proxy / Host IP */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest px-1 text-slate-500">Proxy (Host:Port)</label>
                    <div className="relative">
                      <Zap size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
                      <input 
                        type="text" 
                        value={proxy}
                        onChange={e => setProxy(e.target.value)}
                        placeholder="1.2.3.4:8080"
                        className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-100 outline-none font-bold text-xs text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Extra Headers */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Stealth Headers (JSON)</label>
                    <Terminal size={14} className="text-slate-300" />
                  </div>
                  <textarea 
                    value={extraHeaders}
                    onChange={e => setExtraHeaders(e.target.value)}
                    className="w-full h-48 p-4 rounded-xl border border-gray-100 outline-none font-mono text-[10px] text-slate-900 focus:border-blue-200 bg-slate-50/50 transition-all resize-none"
                  />
                  <p className="text-[9px] font-bold text-slate-400 px-1 italic">Pre-populated with high-stealth defaults. Modify with caution.</p>
                </div>
              </div>
            )}
          </div>

          <div className="relative py-4">
             <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-gray-100"></span></div>
             <div className="relative flex justify-center text-[10px] uppercase font-black tracking-widest text-slate-300 bg-white px-2">OR SELECT SOURCES</div>
          </div>

          {/* Registered Sources */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
               <label className="text-[11px] font-black uppercase tracking-widest text-slate-900">Active Travel Sources</label>
               <button 
                 onClick={() => setSelectedIds(sources.map(s => s.id))}
                 className="text-[10px] font-black text-blue-600 uppercase hover:underline"
               >
                 Select All
               </button>
            </div>

            {fetching ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4 bg-slate-50 rounded-3xl border-2 border-dashed border-gray-100">
                <Loader2 size={32} className="animate-spin text-blue-500" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading Sources...</p>
              </div>
            ) : sources.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4 bg-slate-50 rounded-3xl border-2 border-dashed border-gray-100">
                <Globe size={32} className="text-slate-300" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center px-8">No travel scraping sources configured.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {sources.map(source => (
                  <div 
                    key={source.id}
                    onClick={() => handleToggleSource(source.id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer group flex items-center justify-between ${
                      selectedIds.includes(source.id) 
                        ? 'bg-blue-50/50 border-blue-200 ring-2 ring-blue-100/50' 
                        : 'bg-white border-gray-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        selectedIds.includes(source.id) ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                      }`}>
                        <Globe size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900">{source.name}</h4>
                        <p className="text-[10px] font-bold text-slate-400 truncate max-w-[240px] uppercase tracking-tighter">{source.url}</p>
                      </div>
                    </div>
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                      selectedIds.includes(source.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-200 group-hover:border-slate-300'
                    }`}>
                       {selectedIds.includes(source.id) && <CheckCircle2 size={14} className="text-white" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 border-t border-gray-100 bg-slate-50/50 flex flex-col gap-4">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-700">
             <AlertCircle size={18} className="shrink-0" />
             <p className="text-[10px] font-bold leading-tight uppercase tracking-tight">
               Manual triggers bypass the scheduler and run immediately in the background. Results will appear in the destination list once ingested.
             </p>
          </div>
          <div className="flex gap-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-2xl font-bold text-sm transition-all hover:bg-white text-slate-400 border border-gray-200"
            >
              Cancel
            </button>
            <button 
              onClick={handleRunScraper}
              disabled={loading || fetching}
              className="flex-[2] h-12 bg-blue-600 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>Start Travel Scraper</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
