import Link from 'next/link';
import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy | CareerFlow',
  description:
    'Learn how CareerFlow uses cookies and tracking technologies to deliver, improve, and secure our job board and career platform.',
};

export default function CookiePolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h1 className="text-5xl font-black text-[var(--primary)] mb-6">Cookie Policy</h1>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-10">Last Updated: July 19, 2026</p>
      
      <div className="prose prose-lg max-w-none text-slate-600 font-medium space-y-8 [&>section>h2]:text-2xl [&>section>h2]:font-black [&>section>h2]:text-[var(--primary)] [&>section>h2]:mb-4 [&>section>p]:mb-4">
        
        <section>
          <h2>1. Introduction</h2>
          <p>This Cookie Policy explains how CareerFlow (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) uses cookies, web beacons, pixels, and similar tracking technologies when you visit our website, application, and related services (collectively, the &quot;Services&quot;).</p>
          <p>By continuing to browse or use our Services, you agree to our use of cookies and tracking technologies as described in this policy, as well as in our <Link href="/privacy" className="text-blue-600 font-bold hover:underline">Privacy Policy</Link>.</p>
        </section>

        <section>
          <h2>2. What Are Cookies?</h2>
          <p>Cookies are small data files stored on your computer or mobile device when you visit a website. Cookies are widely used by website owners to make their websites work, or to work more efficiently, as well as to provide reporting information.</p>
          <p>Cookies set by the website owner (in this case, CareerFlow) are called &quot;first-party cookies.&quot; Cookies set by parties other than the website owner are called &quot;third-party cookies.&quot; Third-party cookies enable third-party features or functionality to be provided on or through the website (such as analytics, interactive content, and advertising).</p>
        </section>

        <section>
          <h2>3. Types of Cookies We Use</h2>
          <p>We use first-party and third-party cookies for several reasons. Some cookies are required for technical reasons in order for our Services to operate, which we refer to as &quot;essential&quot; or &quot;strictly necessary&quot; cookies. Other cookies enable us to track and target the interests of our users to enhance the experience on our Services.</p>

          <div className="space-y-6 mt-6">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              <h3 className="text-xl font-black text-slate-900 mb-2">Essential / Strictly Necessary Cookies</h3>
              <p className="text-slate-600 text-base mb-3">These cookies are strictly necessary to provide you with services available through our website and to use some of its features, such as access to secure areas, user authentication, and CSRF protection.</p>
              <ul className="list-disc pl-6 space-y-1 text-sm text-slate-600">
                <li><strong>Purpose:</strong> Authentication, security, session integrity, account login status.</li>
                <li><strong>Duration:</strong> Session / Up to 30 days for login persistence.</li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              <h3 className="text-xl font-black text-slate-900 mb-2">Performance &amp; Analytics Cookies</h3>
              <p className="text-slate-600 text-base mb-3">These cookies gather information in aggregate form to help us understand how our Services are being used, measure marketing efficiency, and customize user experiences.</p>
              <ul className="list-disc pl-6 space-y-1 text-sm text-slate-600">
                <li><strong>Purpose:</strong> Page view analytics, feature usage statistics, performance monitoring.</li>
                <li><strong>Duration:</strong> Up to 2 years.</li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              <h3 className="text-xl font-black text-slate-900 mb-2">Functionality &amp; Preference Cookies</h3>
              <p className="text-slate-600 text-base mb-3">These cookies allow our website to remember choices you make (such as search preferences, dark mode, or saved filter settings) and provide enhanced features.</p>
              <ul className="list-disc pl-6 space-y-1 text-sm text-slate-600">
                <li><strong>Purpose:</strong> User preferences, bookmark state, cookie consent preferences.</li>
                <li><strong>Duration:</strong> Up to 1 year.</li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              <h3 className="text-xl font-black text-slate-900 mb-2">Targeting &amp; Marketing Cookies</h3>
              <p className="text-slate-600 text-base mb-3">These cookies are used to make advertising messages more relevant to you. They prevent the same ad from continuously reappearing, ensure ads are properly displayed, and measure conversion rates.</p>
              <ul className="list-disc pl-6 space-y-1 text-sm text-slate-600">
                <li><strong>Purpose:</strong> Campaign attribution, user interest segmenting.</li>
                <li><strong>Duration:</strong> Up to 90 days.</li>
              </ul>
            </div>
          </div>
        </section>

        <section>
          <h2>4. Other Tracking Technologies</h2>
          <p>In addition to cookies, we may use local storage, session storage, and web beacons (or &quot;tracking pixels&quot;) to store data locally in your browser for fast UI updates, save your cookie preferences, or verify email engagement.</p>
        </section>

        <section>
          <h2>5. How You Can Control Cookies</h2>
          <p>You have the right to decide whether to accept or reject non-essential cookies. You can exercise your cookie rights by setting your preferences in our Cookie Consent banner or adjusting your web browser controls.</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li><strong>Browser Controls:</strong> Most web browsers allow you to manage your cookie preferences. You can set your browser to refuse cookies or delete existing cookies. The process varies by browser (Chrome, Safari, Firefox, Edge).</li>
            <li><strong>Opt-Out of Targeted Advertising:</strong> Most advertising networks offer you a way to opt out of targeted advertising. You can learn more at <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline">AboutAds Choices</a> or <a href="https://www.youronlinechoices.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline">Your Online Choices</a>.</li>
          </ul>
        </section>

        <section>
          <h2>6. Updates to This Cookie Policy</h2>
          <p>We may update this Cookie Policy from time to time in order to reflect, for example, changes to the cookies we use or for other operational, legal, or regulatory reasons. Please re-visit this Cookie Policy regularly to stay informed about our use of cookies and related technologies.</p>
          <p>The date at the top of this Cookie Policy indicates when it was last updated.</p>
        </section>

        <section>
          <h2>7. Contact Us</h2>
          <p>If you have any questions about our use of cookies or other technologies, please contact us at:</p>
          <address className="not-italic text-slate-500 mt-2 bg-slate-50 p-4 rounded-xl inline-block border border-slate-100">
            <strong>ZuqoLab CareerFlow Inc.</strong><br />
            Email: info@zuqolab.com<br />
            Or visit our <Link href="/contact" className="text-blue-600 font-bold hover:underline">Contact Page</Link>
          </address>
        </section>

      </div>
    </div>
  );
}
