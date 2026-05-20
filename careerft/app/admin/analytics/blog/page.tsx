'use client';

import React, { useState, useEffect } from 'react';
import { 
  Eye, 
  Search, 
  DollarSign, 
  Clock, 
  ArrowUpRight, 
  Activity, 
  ChevronRight, 
  TrendingUp, 
  BookOpen, 
  Layers, 
  Globe, 
  Percent, 
  Loader2,
  TrendingDown,
  BarChart3,
  MousePointerClick
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export default function BlogAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'seo' | 'revenue' | 'engagement'>('overview');

  useEffect(() => {
    fetchBlogAnalytics();
  }, []);

  const fetchBlogAnalytics = async () => {
    try {
      const result = await adminApi.getBlogAnalytics();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch blog analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[var(--secondary)] mb-4" size={48} />
        <p className="font-bold text-slate-500">Compiling content intelligence & search telemetry...</p>
      </div>
    );
  }

  const summary = data?.summary ?? {
    total_views: 0,
    total_seo_clicks: 0,
    total_ad_revenue: 0,
    average_bounce_rate: 0,
    average_read_duration: '0m 0s',
  };

  const topArticles = data?.top_articles ?? [];
  const categories = data?.most_viewed_categories ?? [];
  const seoTraffic = data?.seo_traffic ?? { trends: [], keywords: [] };
  const adRevenue = data?.ad_revenue ?? { trends: [], total_earnings: 0, average_epmv: 0 };
  const bounceRateData = data?.bounce_rate_analytics ?? { trends: [], overall: 0 };
  const readDurationData = data?.read_duration_analytics ?? { trends: [], overall: '0s' };

  // Calculate SVG scales
  const maxSeoClicks = seoTraffic.trends.length > 0 
    ? Math.max(...seoTraffic.trends.map((t: any) => t.organic_clicks), 1000) 
    : 1000;
  
  const maxAdEarnings = adRevenue.trends.length > 0
    ? Math.max(...adRevenue.trends.map((t: any) => t.earnings), 50)
    : 50;

  const maxEpmv = adRevenue.trends.length > 0
    ? Math.max(...adRevenue.trends.map((t: any) => t.epmv), 30)
    : 30;

  const maxReadDuration = bounceRateData.trends.length > 0
    ? Math.max(...bounceRateData.trends.map((t: any) => t.read_duration_seconds), 300)
    : 300;

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight" style={{ color: 'var(--primary)' }}>
            Blog & Content Analytics
          </h1>
          <p className="mt-2 font-medium text-sm md:text-base text-slate-500">
            Monitor article views, category popularity, search visibility (SEO), ad earnings, bounce rate, and user read duration.
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/50 dark:border-white/5 shrink-0 self-start md:self-center">
          {(['overview', 'seo', 'revenue', 'engagement'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                activeTab === tab
                  ? 'bg-white dark:bg-slate-800 text-violet-500 shadow-sm border border-slate-200/50 dark:border-white/5'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-white'
              }`}
            >
              {tab === 'seo' ? 'SEO Traffic' : tab === 'revenue' ? 'Ad Revenue' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* Total Pageviews */}
        <StatCard 
          title="Total Pageviews" 
          value={summary.total_views.toLocaleString()} 
          description="Gross content impressions" 
          trend="Overall traffic"
          trendColor="text-violet-500"
          icon={Eye}
          glow="rgba(139, 92, 246, 0.1)"
        />

        {/* SEO Clicks */}
        <StatCard 
          title="SEO Traffic" 
          value={summary.total_seo_clicks.toLocaleString()} 
          description="Organic Google/Bing clicks" 
          trend="Search visibility"
          trendColor="text-blue-500"
          icon={Globe}
          glow="rgba(59, 130, 246, 0.1)"
        />

        {/* Ad Revenue */}
        <StatCard 
          title="Ad Revenue" 
          value={`$${summary.total_ad_revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          description="Aggregate display ads payout" 
          trend="Content monetization"
          trendColor="text-emerald-500"
          icon={DollarSign}
          glow="rgba(16, 185, 129, 0.1)"
        />

        {/* Average Bounce Rate */}
        <StatCard 
          title="Avg. Bounce Rate" 
          value={`${summary.average_bounce_rate}%`} 
          description="Single page drop-offs" 
          trend={summary.average_bounce_rate > 45 ? "Optimize links" : "Strong engagement"}
          trendColor={summary.average_bounce_rate > 45 ? "text-amber-500" : "text-emerald-500"}
          icon={Activity}
          glow="rgba(245, 158, 11, 0.1)"
        />

        {/* Avg. Read Duration */}
        <StatCard 
          title="Avg. Read Duration" 
          value={summary.average_read_duration} 
          description="Average user focus span" 
          trend="Reading depth"
          trendColor="text-violet-500"
          icon={Clock}
          glow="rgba(139, 92, 246, 0.1)"
        />
      </div>

      {/* Dynamic Content based on Active Tab */}
      
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Top Articles Table */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="xl:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Top Performing Articles</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Articles ranked by total traffic volume with engagement benchmarks.</p>
                </div>
                <BookOpen size={20} className="text-violet-500" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pl-2">Title</th>
                      <th className="pb-3 text-right">Views</th>
                      <th className="pb-3 text-right">SEO Clicks</th>
                      <th className="pb-3 text-right">Read Time</th>
                      <th className="pb-3 text-right">Bounce Rate</th>
                      <th className="pb-3 text-right pr-2">Ad Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {topArticles.map((article: any, index: number) => (
                      <tr key={article.id} className="text-xs hover:bg-slate-50/50 dark:hover:bg-white/2 transition-colors duration-250 group">
                        <td className="py-3 pl-2 max-w-[240px] md:max-w-[320px] truncate font-bold text-slate-700 dark:text-slate-300">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black text-slate-400 w-4">{index + 1}</span>
                            <span className="truncate group-hover:text-violet-500 transition-colors" title={article.title}>{article.title}</span>
                          </div>
                        </td>
                        <td className="py-3 text-right font-black">{article.views.toLocaleString()}</td>
                        <td className="py-3 text-right text-slate-400 font-semibold">{article.seo_traffic.toLocaleString()}</td>
                        <td className="py-3 text-right text-slate-400 font-semibold">{article.read_duration}</td>
                        <td className={`py-3 text-right font-bold ${article.bounce_rate > 45 ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {article.bounce_rate}%
                        </td>
                        <td className="py-3 text-right text-emerald-500 font-black pr-2">
                          ${article.ad_revenue.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Most Viewed Categories */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-violet-500 mb-2">
                <Layers size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Categories</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Most Viewed Categories</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Direct views distribution by content vertical classification.</p>

              <div className="mt-6 space-y-4">
                {categories.map((cat: any) => (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--primary)' }}>{cat.name}</span>
                      <span className="text-slate-400">{cat.views.toLocaleString()} ({cat.percentage}%)</span>
                    </div>
                    {/* Bar graphic */}
                    <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-600 to-indigo-500 rounded-full" 
                        style={{ width: `${cat.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span>Dynamic classification</span>
              <span className="text-violet-500">Live DB Metrics</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'seo' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* SEO Performance Chart */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="xl:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Search Clicks & Impressions History</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Monthly evaluation of organic search traffic performance.</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Clicks</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-400" /> Impressions</div>
                </div>
              </div>

              {/* SVG Trend Line / Area Chart */}
              <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
                {seoTraffic.trends.map((t: any, i: number) => {
                  const clickPercentage = Math.min((t.organic_clicks / maxSeoClicks) * 80, 80);
                  const impPercentage = Math.min((t.impressions / (maxSeoClicks * 8)) * 80, 80); // Scaled to fit together nicely

                  return (
                    <div key={t.month} className="flex flex-col items-center flex-1 group relative">
                      <div className="w-full flex items-end justify-center h-44 relative">
                        {/* Tooltip */}
                        <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap border border-white/10">
                          <div>Organic Clicks: {t.organic_clicks.toLocaleString()}</div>
                          <div>Impressions: {t.impressions.toLocaleString()}</div>
                          <div>Avg. CTR: {t.ctr}%</div>
                        </div>

                        {/* Impressions Bar */}
                        <div 
                          className="w-4 rounded-t-lg bg-violet-400/20 group-hover:bg-violet-400/30 transition-all duration-300 mr-1"
                          style={{ height: `${Math.max(impPercentage, 8)}%` }}
                        />

                        {/* Clicks Bar */}
                        <div 
                          className="w-4 rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-500 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(59,130,246,0.15)] group-hover:shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                          style={{ height: `${Math.max(clickPercentage, 12)}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">{t.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Search Keywords */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-blue-500 mb-2">
                <Search size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Keywords</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Top Search Keywords</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Queries driving the highest organic click volume from SERPs.</p>

              <div className="mt-6 space-y-4">
                {seoTraffic.keywords.map((kw: any, index: number) => (
                  <div 
                    key={kw.keyword} 
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 hover:scale-[1.02] transition-transform duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center font-bold text-xs text-blue-500 uppercase">
                        {index + 1}
                      </div>
                      <div>
                        <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">{kw.keyword}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Avg. Position: {kw.position}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs font-black text-blue-500">{kw.clicks.toLocaleString()}</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{kw.impressions.toLocaleString()} Imps</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span>Google Search Console Data</span>
              <span className="text-blue-500">Rankings telemetry</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'revenue' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Ad Revenue Monthly History */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="xl:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Content Ad Earnings & EPMV</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Earnings and Earnings Per Mille Pageviews (EPMV) monthly evaluation.</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Earnings (USD)</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> EPMV (USD)</div>
                </div>
              </div>

              {/* SVG Monthly Ad Earnings Bar Chart */}
              <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
                {adRevenue.trends.map((t: any) => {
                  const earnPercentage = Math.min((t.earnings / maxAdEarnings) * 80, 80);
                  const epmvPercentage = Math.min((t.epmv / maxEpmv) * 80, 80); // Dynamic scale

                  return (
                    <div key={t.month} className="flex flex-col items-center flex-1 group">
                      <div className="w-full flex items-end justify-center h-44 relative gap-1">
                        {/* Tooltip */}
                        <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap border border-white/10">
                          <div>Earnings: ${t.earnings.toLocaleString()}</div>
                          <div>EPMV: ${t.epmv}</div>
                          <div>Pageviews: {t.pageviews.toLocaleString()}</div>
                        </div>

                        {/* Earnings Bar */}
                        <div 
                          className="w-5 rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.15)] group-hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                          style={{ height: `${Math.max(earnPercentage, 10)}%` }}
                        />

                        {/* EPMV Line Indicator (rendered as a small bar/dot indicator for simplicity & beauty) */}
                        <div 
                          className="w-1.5 rounded-full bg-indigo-400 opacity-60 group-hover:opacity-100 transition-all duration-300"
                          style={{ height: `${Math.max(epmvPercentage, 15)}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">{t.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ad Monetization Details */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-emerald-500 mb-2">
                <DollarSign size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Monetization</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Ad revenue pages</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Revenue generation and layout monetization metrics.</p>

              <div className="mt-6 space-y-4">
                {topArticles.slice(0, 5).map((article: any) => (
                  <div 
                    key={article.id} 
                    className="p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 hover:scale-[1.02] transition-transform duration-300"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold truncate max-w-[170px]" style={{ color: 'var(--primary)' }} title={article.title}>
                        {article.title}
                      </span>
                      <span className="text-xs font-black text-emerald-500">${article.ad_revenue.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-widest text-slate-400">
                      <span>{article.views.toLocaleString()} Views</span>
                      <span>Est. EPMV: ${(article.ad_revenue / (article.views / 1000)).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span>Overall Average EPMV</span>
              <span className="text-emerald-500 font-black">${adRevenue.average_epmv.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'engagement' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* User Focus & Attention History */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="xl:col-span-2 p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Read duration</h3>
                  <p className="text-xs font-semibold text-slate-400 mt-1">Average user attention duration compared over 6 months.</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Read Duration</div>
                </div>
              </div>

              {/* SVG Trend Line / Area Chart for Read Duration */}
              <div className="relative h-64 w-full flex items-end justify-between pt-6 px-4">
                {bounceRateData.trends.map((t: any) => {
                  // Normalize duration to maxReadDuration (scaled to 80%)
                  const durPercentage = Math.min((t.read_duration_seconds / maxReadDuration) * 80, 80);

                  return (
                    <div key={t.month} className="flex flex-col items-center flex-1 group">
                      <div className="w-full flex items-end justify-center h-44 relative">
                        {/* Tooltip */}
                        <div className="absolute -top-12 bg-slate-900 text-white text-[9px] font-bold py-1.5 px-2.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 shadow-xl whitespace-nowrap border border-white/10">
                          <div>Avg. Read Time: {t.read_duration_formatted}</div>
                          <div>Estimated bounce: {t.bounce_rate}%</div>
                        </div>

                        {/* Duration Bar */}
                        <div 
                          className="w-8 rounded-t-lg bg-gradient-to-t from-violet-600 to-indigo-500 opacity-80 group-hover:opacity-100 transition-all duration-300 shadow-[0_0_15px_rgba(139,92,246,0.15)] group-hover:shadow-[0_0_20px_rgba(139,92,246,0.3)]"
                          style={{ height: `${Math.max(durPercentage, 10)}%` }}
                        />
                      </div>

                      <span className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">{t.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bounce rate overview */}
          <div 
            style={{
              background: 'var(--card-bg)',
              borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
              boxShadow: '0 15px 40px -15px color-mix(in srgb, var(--primary) 4%, transparent)'
            }}
            className="p-6 rounded-[1rem] border flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-rose-500 mb-2">
                <Activity size={18} />
                <span className="text-xs font-black uppercase tracking-widest">Retention</span>
              </div>
              <h3 className="text-base font-black tracking-tight" style={{ color: 'var(--primary)' }}>Bounce rate</h3>
              <p className="text-xs font-semibold text-slate-400 mt-1">Evaluation of monthly reader drop-off bounce ratios.</p>

              <div className="mt-6 space-y-4">
                {bounceRateData.trends.map((t: any) => (
                  <div key={t.month} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="uppercase tracking-wider text-slate-400">{t.month}</span>
                      <span style={{ color: 'var(--primary)' }}>{t.bounce_rate}%</span>
                    </div>
                    {/* Bar graphic */}
                    <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${t.bounce_rate > 45 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                        style={{ width: `${t.bounce_rate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 mt-6 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span>Aggregated Benchmark</span>
              <span className="text-emerald-500 font-black">Healthy Retention</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Reusable Custom Stat Card Component
interface StatCardProps {
  title: string;
  value: string;
  description: string;
  trend: string;
  trendColor: string;
  icon: React.ComponentType<any>;
  glow: string;
}

function StatCard({ title, value, description, trend, trendColor, icon: Icon, glow }: StatCardProps) {
  return (
    <div 
      style={{
        background: 'var(--card-bg)',
        borderColor: 'color-mix(in srgb, var(--primary) 6%, transparent)',
        boxShadow: `0 15px 40px -15px ${glow}`
      }}
      className="px-4 py-3 rounded-[1rem] border flex flex-col justify-between relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 animate-in fade-in"
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</span>
          <div 
            className="p-2 rounded-xl border"
            style={{ 
              borderColor: 'color-mix(in srgb, var(--primary) 8%, transparent)',
              background: 'color-mix(in srgb, var(--primary) 2%, transparent)' 
            }}
          >
            <Icon size={16} className="text-slate-400 group-hover:text-slate-600 dark:group-hover:text-white transition-colors duration-300" />
          </div>
        </div>

        <h2 
          className="text-lg md:text-xl font-black tracking-tight leading-none"
          style={{ color: 'var(--primary)' }}
        >
          {value}
        </h2>
        <p className="text-[11px] font-semibold text-slate-400 mt-2">{description}</p>
      </div>

      <div className="border-t border-slate-100 dark:border-white/5 pt-2 my-1 flex items-center justify-between">
        <span className={`text-[10px] font-black uppercase tracking-wider ${trendColor}`}>{trend}</span>
      </div>
    </div>
  );
}
