'use client';

import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Globe,
  CreditCard,
  Cpu,
  Mail,
  Clock,
  BarChart3,
  RefreshCw,
  Settings,
  Briefcase,
  Plane,
  Building2,
  Users,
  Megaphone,
  ChevronDown,
  ChevronRight,
  GitMerge,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export const NAV_ITEMS = [
  { href: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/pricing', icon: CreditCard, label: 'Pricing Plans' },
  {
    label: 'Analytics',
    icon: BarChart3,
    children: [
      { href: '/admin/analytics/recruitment', label: 'Recruitment' },
      { href: '/admin/analytics/users', label: 'Users' },
      { href: '/admin/analytics/revenue', label: 'Revenue' },
      { href: '/admin/analytics/blog', label: 'Blog & Content' },
      { href: '/admin/analytics/resume', label: 'Resume Builder' },
      { href: '/admin/analytics/geo', label: 'Geographic' },
    ]
  },
  {
    label: 'Marketing',
    icon: Mail,
    children: [
      { href: '/admin/mail', label: 'Email Campaign' },
      { href: '/admin/marketing/company-hunting', label: 'Company Hunting' },
    ]
  },
  {
    label: 'CMS',
    icon: FileText,
    children: [
      { href: '/admin/contacts', label: 'Contact Messages' },
      { href: '/admin/newsletter', label: 'Newsletter Subscribers' },
      { href: '/admin/social', label: 'Social Accounts' },
      { href: '/admin/testimonials', label: 'Testimonials' },
      { href: '/admin/company-reviews', label: 'Company Reviews' },
    ]
  },
  {
    label: 'Manage Users',
    icon: Users,
    children: [
      { href: '/admin/employers', label: 'Employers' },
      { href: '/admin/candidates', label: 'Candidates' },
      { href: '/admin/interviewers', label: 'Interviewers' },
      { href: '/admin/authors', label: 'Authors' },
      { href: '/admin/admins', label: 'Admins' },
    ]
  },
  {
    label: 'Locations',
    icon: Globe,
    children: [
      { href: '/admin/locations/countries', label: 'Countries' },
      { href: '/admin/locations/states', label: 'States' },
      { href: '/admin/locations/cities', label: 'Cities' },
    ]
  },
  { href: '/admin/categories', icon: FileText, label: 'Categories' },
  { href: '/admin/companies', icon: Building2, label: 'Companies' },
  { href: '/admin/jobs', icon: Briefcase, label: 'Job Listings' },
  { href: '/admin/blogs', icon: FileText, label: 'Blog Posts' },
  { href: '/admin/author-topics', icon: FileText, label: 'Author Topics' },
  { href: '/admin/content-submissions', icon: FileText, label: 'Author Submissions' },
  { href: '/admin/travel', icon: Plane, label: 'Travel Listings' },
  { href: '/admin/advert-requests', icon: Megaphone, label: 'Advert Bookings' },
  { href: '/admin/advert-slots', icon: Megaphone, label: 'Advert Slots' },
  { href: '/admin/ad-codes', icon: Megaphone, label: 'Ad Codes' },
  { href: '/admin/pipelines', icon: GitMerge, label: 'Pipeline Templates' },
  { href: '/admin/question-bank', icon: FileText, label: 'Question Bank' },
  { href: '/admin/interview-prep', icon: FileText, label: 'Interview Prep Hub' },
  { href: '/admin/interview-packs', icon: FileText, label: 'Interview Packs' },
  { href: '/admin/assessment-errors', icon: FileText, label: 'Assessment Errors' },
  { href: '/admin/resume-templates', icon: FileText, label: 'Resume Templates' },
  { href: '/admin/scraping-sources', icon: Globe, label: 'Scraping Sources' },
  { href: '/admin/ai-providers', icon: Cpu, label: 'AI Providers' },
  { href: '/admin/payment-gateways', icon: CreditCard, label: 'Payment Gateways' },
  { href: '/admin/logs', icon: Clock, label: 'System Logs' },
];

interface SidebarProps {
  expanded: boolean;
  isMobile?: boolean;
  setExpanded?: (expanded: boolean) => void;
}

export function Sidebar({ expanded, isMobile, setExpanded }: SidebarProps) {
  const pathname = usePathname();
  const hoverTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const sidebarRef = React.useRef<HTMLDivElement>(null);

  const [activeSubPanel, setActiveSubPanel] = React.useState<{ label: string; children: any[] } | null>(null);

  const [isSubPanelOpen, setIsSubPanelOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const activeNav = NAV_ITEMS.find(item => item.children?.some(c => pathname === c.href || pathname.startsWith(c.href + '/')));
    if (activeNav) {
      setActiveSubPanel({ label: activeNav.label, children: activeNav.children! });
      setIsSubPanelOpen(true);
      setMobileMenuOpen(true);
    } else {
      setIsSubPanelOpen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setIsSubPanelOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const handleMouseEnterItem = (item: any) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setActiveSubPanel({ label: item.label, children: item.children });
    setIsSubPanelOpen(true);
  };

  const handleMouseLeaveItem = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      const activeNav = NAV_ITEMS.find(item => item.children?.some(c => pathname === c.href || pathname.startsWith(c.href + '/')));
      if (activeNav) {
        setActiveSubPanel({ label: activeNav.label, children: activeNav.children! });
        setIsSubPanelOpen(true);
      } else {
        setIsSubPanelOpen(false);
      }
    }, 200);
  };

  const handleMouseEnterPanel = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
  };

  const handleMouseLeavePanel = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      const activeNav = NAV_ITEMS.find(item => item.children?.some(c => pathname === c.href || pathname.startsWith(c.href + '/')));
      if (activeNav) {
        setActiveSubPanel({ label: activeNav.label, children: activeNav.children! });
        setIsSubPanelOpen(true);
      } else {
        setIsSubPanelOpen(false);
      }
    }, 200);
  };

  const sidebarStyles: React.CSSProperties = {
    background: 'var(--admin-sidebar-dark)',
    borderRight: '1px solid rgba(255, 255, 255, 0.05)',
    width: expanded ? '240px' : '72px',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    position: isMobile ? 'fixed' : 'sticky',
    left: isMobile && !expanded ? '-240px' : '0',
    top: 0,
    height: '100vh',
    zIndex: 50,
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && expanded && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-300"
          onClick={() => setExpanded?.(false)}
        />
      )}

      <div className="flex z-40" ref={sidebarRef}>
        <aside
          style={sidebarStyles}
          className="flex flex-col py-6 shrink-0 relative z-50"
        >
          {/* Logo Section - Fixed at top */}
          <div className="flex items-center px-4 gap-3 mb-8 shrink-0">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/logos/logo.png"
                alt="CareerFlow Logo"
                className={`w-auto transition-all duration-300 ${expanded ? 'h-10 md:h-12' : 'h-8'}`}
                style={{ filter: 'brightness(0) invert(1)' }}
              />
            </Link>
          </div>

          {/* Navigation - Scrollable area */}
          <nav className="flex flex-col gap-1.5 flex-1 px-3 overflow-y-auto custom-scrollbar overflow-x-hidden">
            {NAV_ITEMS.map((item) => {
              if ('children' in item && item.children) {
                const isChildActive = item.children.some(child => pathname === child.href);
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="flex flex-col gap-1"
                    onMouseEnter={() => !isMobile && handleMouseEnterItem(item)}
                    onMouseLeave={() => !isMobile && handleMouseLeaveItem()}
                  >
                    <div
                      onClick={() => {
                        if (isMobile) {
                          setMobileMenuOpen(prev => !prev);
                        } else {
                          if (activeSubPanel?.label === item.label) {
                            setIsSubPanelOpen(prev => !prev);
                          } else {
                            setActiveSubPanel({ label: item.label, children: item.children });
                            setIsSubPanelOpen(true);
                          }
                        }
                      }}
                      className={`
                      flex items-center justify-between rounded-xl px-3 py-2 cursor-pointer transition-all duration-200 group
                      ${isChildActive ? 'bg-white/5 text-white' : 'hover:bg-white/5 text-white/60'}
                    `}
                    >
                      <div className="flex items-center gap-3">
                        <span className="shrink-0 flex items-center justify-center w-6 h-6 transition-transform group-hover:scale-110">
                          <Icon size={20} />
                        </span>
                        <span
                          className={`text-sm font-semibold whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 pointer-events-none'}`}
                        >
                          {item.label}
                        </span>
                      </div>
                      {expanded && (
                        <span className="text-white/40 shrink-0">
                          <ChevronRight
                            size={16}
                            className={`transition-transform duration-300 ${((isMobile ? mobileMenuOpen : isSubPanelOpen) && (isMobile || activeSubPanel?.label === item.label)) ? 'rotate-90' : ''}`}
                          />
                        </span>
                      )}
                    </div>

                    {/* Standard vertical dropdown (rendered only on mobile/tablet viewports) */}
                    {isMobile && mobileMenuOpen && (
                      <div className="flex flex-col gap-1 pl-4 border-l border-white/10 ml-6 mt-1 animate-in slide-in-from-top-1 duration-200">
                        {item.children.map((child) => {
                          const isActive = pathname === child.href;
                          return (
                            <Link key={child.href} href={child.href} onClick={() => setExpanded?.(false)}>
                              <div
                                className={`
                                rounded-lg px-3 py-1.5 cursor-pointer text-xs font-semibold transition-all duration-200
                                ${isActive ? 'text-white' : 'text-white/50 hover:text-white hover:bg-white/5'}
                              `}
                                style={{
                                  background: isActive ? 'var(--accent)' : 'transparent',
                                  boxShadow: isActive ? '0 4px 10px color-mix(in srgb, var(--accent) 25%, transparent)' : 'none',
                                }}
                              >
                                {child.label}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} title={!expanded ? item.label : ''}>
                  <SidebarItem icon={<Icon size={20} />} label={item.label} expanded={expanded} active={pathname === item.href} />
                </Link>
              );
            })}
          </nav>

          {/* Footer Actions - Fixed at bottom */}
          <div className="flex flex-col gap-1.5 px-3 pt-4 border-t mt-4 shrink-0" style={{ borderColor: 'rgba(255, 255, 255, 0.05)' }}>
            <Link href="/admin/settings" title={!expanded ? 'Settings' : ''}>
              <SidebarItem icon={<Settings size={20} />} label="Settings" expanded={expanded} active={pathname === '/admin/settings'} />
            </Link>
          </div>

          {/* Horizontal Forward Sub-panel (Floating rounded dropdown next to Analytics menu item) */}
          <div
            onMouseEnter={handleMouseEnterPanel}
            onMouseLeave={handleMouseLeavePanel}
            className={`
            hidden lg:flex flex-col border transition-all duration-300 ease-in-out select-none
            ${isSubPanelOpen ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2 pointer-events-none'}
          `}
            style={{
              background: 'var(--admin-sidebar-dark)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              boxShadow: '10px 15px 30px rgba(0, 0, 0, 0.5)',
              borderRadius: '.7rem',
              position: 'absolute',
              left: 'calc(100% + 2px)', // positioned beautifully floating slightly away from sidebar
              width: '180px',
              overflow: 'hidden',
              top: '80px', // Fallback, we'll try to let CSS handle it if possible, but kept static for now
              height: isSubPanelOpen ? 'auto' : '0px',
              padding: isSubPanelOpen ? '20px 16px' : '0px',
              zIndex: 100,
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            {activeSubPanel && (
              <div className="space-y-4 animate-in fade-in duration-300 slide-in-from-left-2">
                <div className="text-[10px] font-black uppercase tracking-widest text-white/70 pl-2">
                  {activeSubPanel.label}
                </div>
                <div className="flex flex-col gap-1">
                  {activeSubPanel.children.map((child: any) => {
                    const isActive = pathname === child.href;
                    return (
                      <Link key={child.href} href={child.href} onClick={() => setIsSubPanelOpen(false)}>
                        <div
                          className={`
                          rounded-lg px-4 py-2 cursor-pointer text-sm font-semibold transition-all duration-200
                          ${isActive ? 'text-white' : 'text-white/60 hover:text-white hover:bg-white/5'}
                        `}
                          style={{
                            background: isActive ? 'var(--accent)' : 'transparent',
                            boxShadow: isActive ? '0 4px 10px color-mix(in srgb, var(--accent) 25%, transparent)' : 'none',
                          }}
                        >
                          {child.label}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

function SidebarItem({
  icon,
  label,
  active = false,
  expanded,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  expanded: boolean;
}) {
  return (
    <div
      className={`
        flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer transition-all duration-200 group
        ${active ? 'shadow-md' : 'hover:bg-white/5'}
      `}
      style={{
        background: active ? 'var(--accent)' : 'transparent',
        color: active ? '#ffffff' : 'rgba(255, 255, 255, 0.6)',
        boxShadow: active ? '0 4px 12px color-mix(in srgb, var(--accent) 30%, transparent)' : 'none',
      }}
    >
      <span className="shrink-0 flex items-center justify-center w-6 h-6 transition-transform group-hover:scale-110">
        {icon}
      </span>
      <span
        className={`text-sm font-semibold whitespace-nowrap transition-all duration-300 ${expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 pointer-events-none'}`}
      >
        {label}
      </span>
    </div>
  );
}
