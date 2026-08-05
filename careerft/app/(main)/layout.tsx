'use client';

import React from 'react';
import Header from './components/Header';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import { usePathname, useRouter } from 'next/navigation';
import { DestinationSection, ResumeSection } from './components/FeatureSections';
import { FiltersProvider, useFilters } from './context/FiltersContext';
import { AdCodesProvider } from './context/AdCodesContext';

export type FlowType = 'jobs' | 'blog' | 'travel';

// Inner layout reads from context — avoids broken cloneElement pattern
function MainLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { filters, setFilters, flow, setFlow } = useFilters();
  
  // Pages that should have a clean layout without sidebars
  const isHomepage = pathname === '/';
  const isCleanPage = pathname?.includes('/resume-builder') || pathname?.includes('/resume') || pathname === '/';

  const previousPathname = React.useRef(pathname);

  React.useEffect(() => {
    if (pathname !== previousPathname.current) {
      setFilters(prev => ({ ...prev, q: undefined }));
      previousPathname.current = pathname;
    }
  }, [pathname, setFilters]);

  const handleSearch = (q: string) => {
    setFilters(prev => ({ ...prev, q: q || undefined, page: 1 }));
    
    if (isCleanPage && q) {
      router.push('/');
    }
  };

  const handleFiltersChange = (nextFilters: import('../../lib/api').JobFilters) => {
    setFilters(nextFilters);
  };

  const handleFlowChange = (nextFlow: FlowType) => {
    setFlow(nextFlow);
    setFilters(prev => ({
      ...prev,
      category_id: undefined,
      salary_min: undefined,
      salary_max: undefined,
      type: undefined,
      location: undefined,
      page: 1,
    }));
  };


  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-0" style={{ background: 'var(--background)' }}>
      {/* Navbar */}
      <Header onSearch={handleSearch} searchQuery={filters.q ?? ''} flow={flow} />

      {/* Main Container */}
      {isCleanPage ? (
        <main className="flex-1">
          {children}
        </main>
      ) : (
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            
            {/* Left Sidebar (Desktop Only, Homepage Only) */}
            {isHomepage && (
              <aside className="hidden lg:block w-72 shrink-0">
                <div className="sticky top-24 self-start">
                  <LeftSidebar 
                    filters={filters} 
                    onFiltersChange={handleFiltersChange} 
                    flow={flow}
                    onFlowChange={handleFlowChange}
                  />
                </div>
              </aside>
            )}

            {/* Main Content Feed */}
            <main className="flex-1 min-w-0">
              {children}
            </main>

            {/* Right Sidebar (Desktop Only, Homepage Only) */}
            {isHomepage && (
              <aside className="hidden xl:block w-80 shrink-0">
                <div className="sticky top-24 self-start">
                  <RightSidebar />
                </div>
              </aside>
            )}

          </div>
        </div>
      )}

      {/* Cross-module promotion (Homepage Only) */}
      {!isCleanPage && isHomepage && (
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mb-12">
          <DestinationSection />
          <ResumeSection />
        </div>
      )}

      <Footer />
      <MobileBottomNav />
    </div>
  );
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FiltersProvider>
      <AdCodesProvider>
        <MainLayoutInner>{children}</MainLayoutInner>
      </AdCodesProvider>
    </FiltersProvider>
  );
}
