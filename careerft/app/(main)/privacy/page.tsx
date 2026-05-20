import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h1 className="text-5xl font-black text-[var(--primary)] mb-10">Privacy Policy</h1>
      
      <div className="prose prose-lg max-w-none text-soft font-medium space-y-8">
        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">1. Introduction</h2>
          <p>Welcome to CareerFlow. We are committed to protecting your personal information and your right to privacy. If you have any questions or concerns about our policy, or our practices with regards to your personal information, please contact us.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">2. Information We Collect</h2>
          <p>We collect personal information that you voluntarily provide to us when you register on the Services, express an interest in obtaining information about us or our products and Services, when you participate in activities on the Services (such as by posting messages in our online forums or entering competitions, contests or giveaways) or otherwise when you contact us.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">3. How We Use Your Information</h2>
          <p>We use personal information collected via our Services for a variety of business purposes described below. We process your personal information for these purposes in reliance on our legitimate business interests, in order to enter into or perform a contract with you, with your consent, and/or for compliance with our legal obligations.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">4. Cookies and Tracking</h2>
          <p>We may use cookies and similar tracking technologies (like web beacons and pixels) to access or store information. Specific information about how we use such technologies and how you can refuse certain cookies is set out in our Cookie Policy.</p>
        </section>

        <section>
          <h2 className="text-2xl font-black text-[var(--primary)] mb-4">5. Contact Us</h2>
          <p>If you have questions or comments about this policy, you may email us at privacy@careerflow.com</p>
        </section>
      </div>
    </div>
  );
}
