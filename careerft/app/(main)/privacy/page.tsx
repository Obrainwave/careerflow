import Link from 'next/link';
import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h1 className="text-5xl font-black text-[var(--primary)] mb-6">Privacy Policy</h1>
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-10">Last Updated: {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
      
      <div className="prose prose-lg max-w-none text-slate-600 font-medium space-y-10 [&>section>h2]:text-2xl [&>section>h2]:font-black [&>section>h2]:text-[var(--primary)] [&>section>h2]:mb-4 [&>section>p]:mb-4">
        
        <section>
          <h2>1. Introduction</h2>
          <p>Welcome to CareerFlow ("we," "our," or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website and use our services (collectively, the "Services").</p>
          <p>Please read this privacy notice carefully as it will help you understand what we do with the information that we collect.</p>
        </section>

        <section>
          <h2>2. Information We Collect</h2>
          <p>We collect personal information that you voluntarily provide to us when you register on the Services, express an interest in obtaining information about us or our products and Services, when you participate in activities on the Services, or otherwise when you contact us.</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li><strong>Personal Information Provided by You:</strong> Names, email addresses, usernames, passwords, contact preferences, contact or authentication data, and billing addresses.</li>
            <li><strong>Professional Data:</strong> Resumes, employment history, skills, job preferences, and any other information you choose to include in your profile.</li>
            <li><strong>Automatically Collected Information:</strong> IP addresses, browser and device characteristics, operating system, language preferences, referring URLs, device name, country, location, information about how and when you use our Services, and other technical information.</li>
          </ul>
        </section>

        <section>
          <h2>3. How We Use Your Information</h2>
          <p>We use personal information collected via our Services for a variety of business purposes described below. We process your personal information in reliance on our legitimate business interests, in order to enter into or perform a contract with you, with your consent, and/or for compliance with our legal obligations.</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li>To facilitate account creation and logon process.</li>
            <li>To provide and manage the Services, including job matching and application processing.</li>
            <li>To send administrative information to you, such as product, service, and new feature information and/or information about changes to our terms, conditions, and policies.</li>
            <li>To protect our Services and keep them safe and secure (for example, for fraud monitoring and prevention).</li>
            <li>To enforce our terms, conditions, and policies for business purposes, to comply with legal and regulatory requirements or in connection with our contract.</li>
          </ul>
        </section>

        <section>
          <h2>4. Information Sharing and Disclosure</h2>
          <p>We only share information with your consent, to comply with laws, to provide you with services, to protect your rights, or to fulfill business obligations. We may process or share your data that we hold based on the following legal basis:</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li><strong>Consent:</strong> We may process your data if you have given us specific consent to use your personal information for a specific purpose.</li>
            <li><strong>Performance of a Contract:</strong> Where we have entered into a contract with you, we may process your personal information to fulfill the terms of our contract.</li>
            <li><strong>Legal Obligations:</strong> We may disclose your information where we are legally required to do so in order to comply with applicable law, governmental requests, a judicial proceeding, court order, or legal process.</li>
            <li><strong>Vital Interests:</strong> We may disclose your information where we believe it is necessary to investigate, prevent, or take action regarding potential violations of our policies, suspected fraud, situations involving potential threats to the safety of any person and illegal activities.</li>
          </ul>
        </section>

        <section>
          <h2>5. Data Retention</h2>
          <p>We will only keep your personal information for as long as it is necessary for the purposes set out in this privacy notice, unless a longer retention period is required or permitted by law (such as tax, accounting or other legal requirements). No purpose in this notice will require us keeping your personal information for longer than the period of time in which users have an account with us.</p>
          <p>When we have no ongoing legitimate business need to process your personal information, we will either delete or anonymize such information, or, if this is not possible (for example, because your personal information has been stored in backup archives), then we will securely store your personal information and isolate it from any further processing until deletion is possible.</p>
        </section>

        <section>
          <h2>6. Security of Your Information</h2>
          <p>We have implemented appropriate technical and organizational security measures designed to protect the security of any personal information we process. However, despite our safeguards and efforts to secure your information, no electronic transmission over the Internet or information storage technology can be guaranteed to be 100% secure, so we cannot promise or guarantee that hackers, cybercriminals, or other unauthorized third parties will not be able to defeat our security, and improperly collect, access, steal, or modify your information.</p>
        </section>

        <section>
          <h2>7. Your Privacy Rights</h2>
          <p>Depending on your location, you may have certain rights regarding your personal information, including the right to:</p>
          <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
            <li>Request access to your personal information and obtain a copy of it.</li>
            <li>Request correction of any inaccurate or incomplete personal information.</li>
            <li>Request deletion of your personal information under certain circumstances.</li>
            <li>Object to or restrict the processing of your personal information.</li>
            <li>Data portability, allowing you to receive your data in a structured, commonly used format.</li>
          </ul>
          <p>To exercise any of these rights, please contact us using the information provided below. We will consider and act upon any request in accordance with applicable data protection laws.</p>
        </section>

        <section>
          <h2>8. Cookies and Tracking Technologies</h2>
          <p>We may use cookies and similar tracking technologies (like web beacons and pixels) to access or store information. Specific information about how we use such technologies and how you can refuse certain cookies is set out in our Cookie Policy. Most Web browsers are set to accept cookies by default. If you prefer, you can usually choose to set your browser to remove cookies and to reject cookies. If you choose to remove cookies or reject cookies, this could affect certain features or services of our Services.</p>
        </section>

        <section>
          <h2>9. Changes to This Privacy Policy</h2>
          <p>We may update this privacy notice from time to time. The updated version will be indicated by an updated "Revised" date and the updated version will be effective as soon as it is accessible. If we make material changes to this privacy notice, we may notify you either by prominently posting a notice of such changes or by directly sending you a notification. We encourage you to review this privacy notice frequently to be informed of how we are protecting your information.</p>
        </section>

        <section>
          <h2>10. Contact Us</h2>
          <p>If you have questions or comments about this notice, you may email us at <strong>info@zuqolab.com</strong> or by sending us message on:<Link href="/contact"> <strong>Contact Us</strong></Link></p>
        </section>

      </div>
    </div>
  );
}
