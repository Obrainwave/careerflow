import React from 'react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h1 className="text-5xl font-black text-[var(--primary)] mb-6">Terms of Service</h1>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-10">Last Updated: {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
      
      <div className="prose prose-lg max-w-none text-slate-600 font-medium space-y-10 [&>section>h2]:text-2xl [&>section>h2]:font-black [&>section>h2]:text-[var(--primary)] [&>section>h2]:mb-4 [&>section>p]:mb-4">
        
        <section>
          <h2>1. Agreement to Terms</h2>
          <p>These Terms of Service constitute a legally binding agreement made between you, whether personally or on behalf of an entity ("you") and CareerFlow ("we," "us" or "our"), concerning your access to and use of our website as well as any other media form, media channel, mobile website or mobile application related, linked, or otherwise connected thereto (collectively, the "Site" or "Services").</p>
          <p>You agree that by accessing the Site, you have read, understood, and agree to be bound by all of these Terms of Service. If you do not agree with all of these Terms of Service, then you are expressly prohibited from using the Site and you must discontinue use immediately.</p>
        </section>

        <section>
          <h2>2. Description of Services</h2>
          <p>CareerFlow provides an online job board, career development resources, an integrated blogging platform, and networking tools for professionals. We reserve the right to modify, suspend, or discontinue the Services at any time, with or without notice, and we will not be liable to you or to any third party for any such modification, suspension, or discontinuance.</p>
        </section>

        <section>
          <h2>3. User Representations and Accounts</h2>
          <p>By using the Site, you represent and warrant that:</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li>All registration information you submit will be true, accurate, current, and complete.</li>
            <li>You will maintain the accuracy of such information and promptly update such registration information as necessary.</li>
            <li>You have the legal capacity and you agree to comply with these Terms of Service.</li>
            <li>You will not access the Site through automated or non-human means, whether through a bot, script, or otherwise, without our express permission.</li>
            <li>You will not use the Site for any illegal or unauthorized purpose.</li>
          </ul>
          <p>If you provide any information that is untrue, inaccurate, not current, or incomplete, we have the right to suspend or terminate your account and refuse any and all current or future use of the Site.</p>
        </section>

        <section>
          <h2>4. Intellectual Property Rights</h2>
          <p>Unless otherwise indicated, the Site is our proprietary property and all source code, databases, functionality, software, website designs, audio, video, text, photographs, and graphics on the Site (collectively, the "Content") and the trademarks, service marks, and logos contained therein (the "Marks") are owned or controlled by us or licensed to us, and are protected by copyright and trademark laws and various other intellectual property rights.</p>
          <p>Except as expressly provided in these Terms of Service, no part of the Site and no Content or Marks may be copied, reproduced, aggregated, republished, uploaded, posted, publicly displayed, encoded, translated, transmitted, distributed, sold, licensed, or otherwise exploited for any commercial purpose whatsoever, without our express prior written permission.</p>
        </section>

        <section>
          <h2>5. User Generated Content</h2>
          <p>The Site may invite you to chat, contribute to, or participate in blogs, message boards, online forums, and other functionality, and may provide you with the opportunity to create, submit, post, display, transmit, perform, publish, distribute, or broadcast content and materials to us or on the Site, including but not limited to text, writings, video, audio, photographs, graphics, comments, suggestions, or personal information or other material (collectively, "Contributions").</p>
          <p>By posting Contributions, you grant us a non-exclusive, worldwide, royalty-free, fully-paid, transferable, sublicensable, perpetual, and irrevocable license to use, reproduce, modify, adapt, publish, translate, create derivative works from, distribute, and display such Contributions throughout the world in any media.</p>
          <p>We reserve the right, but have no obligation, to monitor, edit, or remove Contributions that we determine in our sole discretion are unlawful, offensive, threatening, libelous, defamatory, pornographic, obscene, or otherwise objectionable or violates any party's intellectual property or these Terms of Service.</p>
        </section>

        <section>
          <h2>6. Prohibited Activities</h2>
          <p>You may not access or use the Site for any purpose other than that for which we make the Site available. The Site may not be used in connection with any commercial endeavors except those that are specifically endorsed or approved by us. Prohibited activities include, but are not limited to:</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li>Systematically retrieving data or other content from the Site to create or compile, directly or indirectly, a collection, compilation, database, or directory without written permission from us.</li>
            <li>Tricking, defrauding, or misleading us and other users, especially in any attempt to learn sensitive account information such as user passwords.</li>
            <li>Circumventing, disabling, or otherwise interfering with security-related features of the Site.</li>
            <li>Disparaging, tarnishing, or otherwise harming, in our opinion, us and/or the Site.</li>
            <li>Using any information obtained from the Site in order to harass, abuse, or harm another person.</li>
            <li>Uploading or transmitting viruses, Trojan horses, or other material that interferes with any party's uninterrupted use and enjoyment of the Site.</li>
          </ul>
        </section>

        <section>
          <h2>7. Disclaimer of Warranties</h2>
          <p>THE SITE IS PROVIDED ON AN AS-IS AND AS-AVAILABLE BASIS. YOU AGREE THAT YOUR USE OF THE SITE AND OUR SERVICES WILL BE AT YOUR SOLE RISK. TO THE FULLEST EXTENT PERMITTED BY LAW, WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, IN CONNECTION WITH THE SITE AND YOUR USE THEREOF, INCLUDING, WITHOUT LIMITATION, THE IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.</p>
        </section>

        <section>
          <h2>8. Limitation of Liability</h2>
          <p>IN NO EVENT WILL WE OR OUR DIRECTORS, EMPLOYEES, OR AGENTS BE LIABLE TO YOU OR ANY THIRD PARTY FOR ANY DIRECT, INDIRECT, CONSEQUENTIAL, EXEMPLARY, INCIDENTAL, SPECIAL, OR PUNITIVE DAMAGES, INCLUDING LOST PROFIT, LOST REVENUE, LOSS OF DATA, OR OTHER DAMAGES ARISING FROM YOUR USE OF THE SITE, EVEN IF WE HAVE BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.</p>
        </section>

        <section>
          <h2>9. Indemnification</h2>
          <p>You agree to defend, indemnify, and hold us harmless, including our subsidiaries, affiliates, and all of our respective officers, agents, partners, and employees, from and against any loss, damage, liability, claim, or demand, including reasonable attorneys' fees and expenses, made by any third party due to or arising out of: (1) your Contributions; (2) use of the Site; (3) breach of these Terms of Service; (4) any breach of your representations and warranties set forth in these Terms of Service.</p>
        </section>

        <section>
          <h2>10. Governing Law</h2>
          <p>These Terms shall be governed by and defined following the laws of the State of California, United States. CareerFlow and yourself irrevocably consent that the courts of California shall have exclusive jurisdiction to resolve any dispute which may arise in connection with these terms.</p>
        </section>

        <section>
          <h2>11. Contact Us</h2>
          <p>In order to resolve a complaint regarding the Site or to receive further information regarding use of the Site, please contact us at:</p>
          <address className="not-italic text-slate-500 mt-2 bg-slate-50 p-4 rounded-xl inline-block border border-slate-100">
            <strong>CareerFlow Inc.</strong><br />
            123 Innovation Drive<br />
            Tech Hub, CA 94105<br />
            Email: legal@careerflow.com
          </address>
        </section>

      </div>
    </div>
  );
}
