export function getTrafficSource() {
  if (typeof window === 'undefined') return null;

  const urlParams = new URLSearchParams(window.location.search);
  const referrer = document.referrer;

  // 1. Check for UTM parameters first
  const utmSource = urlParams.get('utm_source');
  const utmMedium = urlParams.get('utm_medium');
  const utmCampaign = urlParams.get('utm_campaign');

  if (utmSource) {
    return { source: utmSource, medium: utmMedium || 'cpc', campaign: utmCampaign || 'none' };
  }

  // 2. Check for ad click identifiers
  if (urlParams.get('fbclid')) return { source: 'facebook', medium: 'paid', campaign: 'fb_ad' };
  if (urlParams.get('gclid')) return { source: 'google', medium: 'catch-all-cpc', campaign: 'google_ad' };

  // 3. Fallback to Referrer parsing
  if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      if (referrerUrl.hostname.includes('google.com')) {
        return { source: 'google', medium: 'organic', campaign: 'none' };
      }
      if (referrerUrl.hostname.includes('facebook.com') || referrerUrl.hostname.includes('t.co')) {
        return { source: referrerUrl.hostname.includes('t.co') ? 'twitter' : 'facebook', medium: 'referral', campaign: 'none' };
      }
      return { source: referrerUrl.hostname, medium: 'referral', campaign: 'none' };
    } catch {
      return { source: referrer, medium: 'referral', campaign: 'none' };
    }
  }

  // 4. Default to Direct traffic
  return { source: 'direct', medium: 'none', campaign: 'none' };
}
