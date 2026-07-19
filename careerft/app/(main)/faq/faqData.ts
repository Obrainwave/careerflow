export interface FaqItem {
  id: string;
  category: 'jobseekers' | 'employers' | 'resumebuilder' | 'account' | 'billing';
  question: string;
  answer: string;
}

export const FAQ_DATA: FaqItem[] = [
  // Job Seekers
  {
    id: 'js-1',
    category: 'jobseekers',
    question: 'How do I search and apply for jobs on CareerFlow?',
    answer:
      'You can browse hundreds of curated remote and hybrid positions directly on our Job Board. Use filters such as location, experience level, salary range, and tech stack to refine your search. Once you find a role, click "Apply Now" to submit your application or complete it via the employer site.',
  },
  {
    id: 'js-2',
    category: 'jobseekers',
    question: 'Are job listings on CareerFlow verified?',
    answer:
      'Yes! Every job posted on CareerFlow undergoes automated anti-spam checks and manual review by our curation team to ensure listings are authentic, active, and scam-free.',
  },
  {
    id: 'js-3',
    category: 'jobseekers',
    question: 'How do job alerts work?',
    answer:
      'You can create personalized job alerts based on your target job titles, preferred locations, and skill sets. We send real-time email notifications whenever matching roles are posted so you never miss an opportunity.',
  },
  {
    id: 'js-4',
    category: 'jobseekers',
    question: 'Is CareerFlow free for job seekers?',
    answer:
      'Yes, searching, applying for jobs, and creating a candidate profile on CareerFlow is 100% free for job seekers.',
  },

  // Employers & Hiring
  {
    id: 'emp-1',
    category: 'employers',
    question: 'How do I post a job on CareerFlow?',
    answer:
      'Create or sign in to your Company account, click "Post a Job", and fill out the role details including responsibilities, requirements, compensation, and location preferences. Once submitted, your job post will go live immediately.',
  },
  {
    id: 'emp-2',
    category: 'employers',
    question: 'What is candidate matching and how does it work?',
    answer:
      'CareerFlow uses intelligent algorithmic matching to analyze candidate profiles and resume skills against your job requirements, ranking top applicants automatically so you can hire faster.',
  },
  {
    id: 'emp-3',
    category: 'employers',
    question: 'Can I feature my job post to reach more candidates?',
    answer:
      'Yes, featured job posts stay pinned to the top of relevant search results and receive priority distribution in our weekly candidate newsletter, delivering up to 3x more qualified applications.',
  },
  {
    id: 'emp-4',
    category: 'employers',
    question: 'How do I manage candidate applications?',
    answer:
      'Your employer dashboard provides a full Kanban-style application management pipeline where you can track candidate stages, schedule interview packs, leave team notes, and export candidate data.',
  },

  // AI Resume Builder
  {
    id: 'rb-1',
    category: 'resumebuilder',
    question: 'How does the AI Resume Builder work?',
    answer:
      'Our AI Resume Builder analyzes your work experience and target job description to suggest keyword enhancements, tailor bullet points for impact, and optimize your resume for Applicant Tracking Systems (ATS).',
  },
  {
    id: 'rb-2',
    category: 'resumebuilder',
    question: 'What formats can I export my resume in?',
    answer:
      'You can export your completed resume in clean, professional PDF format as well as raw text, styled specifically to bypass ATS filters effortlessly.',
  },
  {
    id: 'rb-3',
    category: 'resumebuilder',
    question: 'Is my resume data kept private and secure?',
    answer:
      'Absolutely. Your uploaded resume and personal information are strictly confidential, encrypted at rest and in transit, and never sold or shared with third parties without your explicit consent.',
  },

  // Account & Security
  {
    id: 'acc-1',
    category: 'account',
    question: 'How do I reset my password?',
    answer:
      'Click on "Login", select "Forgot Password?", and enter your registered email address. We will send you a secure password reset token valid for 60 minutes.',
  },
  {
    id: 'acc-2',
    category: 'account',
    question: 'How do I delete my CareerFlow account?',
    answer:
      'You can request account deletion at any time from your Account Settings page or by contacting our privacy team at info@zuqolab.com. All your personal data will be permanently purged in accordance with our Privacy Policy.',
  },
  {
    id: 'acc-3',
    category: 'account',
    question: 'How is my personal data protected?',
    answer:
      'We employ industry-standard encryption protocols (TLS/SSL in transit, AES-256 at rest), strict access control, and regular security audits. Read our Privacy Policy for full details.',
  },

  // Billing & Support
  {
    id: 'bill-1',
    category: 'billing',
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit and debit cards (Visa, MasterCard, American Express, Discover) for Crypto payments. All transactions are securely processed.',
  },
  {
    id: 'bill-2',
    category: 'billing',
    question: 'What is your refund policy?',
    answer:
      'If you are unsatisfied with a paid feature or job posting package, please contact our support team within 14 days of purchase at info@zuqolab.com for assistance or refund evaluation.',
  },
  {
    id: 'bill-3',
    category: 'billing',
    question: 'How can I contact support if my question is not listed here?',
    answer:
      'Our dedicated customer support team is available Monday through Friday. You can reach out directly via our Contact Us page or email info@zuqolab.com.',
  },
];
