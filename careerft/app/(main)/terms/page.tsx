import React from 'react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h1 className="text-5xl font-black text-[var(--primary)] mb-10">Terms of Service</h1>
      
      <div className="prose prose-lg max-w-none text-soft font-medium space-y-8">
        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">1. Agreement to Terms</h2>
          <p>These Terms of Service constitute a legally binding agreement made between you, whether personally or on behalf of an entity ("you") and CareerFlow ("we," "us" or "our"), concerning your access to and use of our website.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">2. Intellectual Property Rights</h2>
          <p>Unless otherwise indicated, the Site is our proprietary property and all source code, databases, functionality, software, website designs, audio, video, text, photographs, and graphics on the Site and the trademarks, service marks, and logos contained therein are owned or controlled by us or licensed to us.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">3. User Representations</h2>
          <p>By using the Site, you represent and warrant that: (1) all registration information you submit will be true, accurate, current, and complete; (2) you will maintain the accuracy of such information and promptly update such registration information as necessary.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">4. Prohibited Activities</h2>
          <p>You may not access or use the Site for any purpose other than that for which we make the Site available. The Site may not be used in connection with any commercial endeavors except those that are specifically endorsed or approved by us.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">5. Governing Law</h2>
          <p>These Terms shall be governed by and defined following the laws of the jurisdiction in which CareerFlow operates.</p>
        </section>
      </div>
    </div>
  );
}
