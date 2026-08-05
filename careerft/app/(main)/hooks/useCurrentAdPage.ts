import { usePathname } from 'next/navigation';

/**
 * Maps the current Next.js pathname to the page identifier used by AdSlot / AdCodesContext.
 * This ensures sidebar ads can be targeted to specific pages.
 */
export function useCurrentAdPage(): string {
  const pathname = usePathname();

  if (pathname === '/') return 'homepage';
  if (pathname === '/blog') return 'blog_list';
  if (pathname.startsWith('/blog/')) return 'blog_post';
  if (pathname === '/jobs') return 'jobs';
  if (pathname.startsWith('/jobs/')) return 'job_details';
  if (pathname === '/companies') return 'companies';
  if (pathname.startsWith('/companies/')) return 'companies';
  if (pathname === '/travel' || pathname === '/destinations') return 'travel_list';
  if (pathname.startsWith('/travel/') || pathname.startsWith('/destinations/')) return 'travel_details';
  if (pathname === '/interview-packs' || pathname === '/interviews') return 'interview_list';
  if (pathname.startsWith('/interview-packs/') || pathname.startsWith('/interviews/')) return 'interview_details';
  if (pathname.startsWith('/resume-builder')) return 'resume_builder';

  // Fallback: strip leading slash and replace slashes with underscores
  return pathname.replace(/^\//, '').replace(/\//g, '_') || 'homepage';
}
