import type { Metadata } from 'next';
import TermsPage from '../terms/page';

export const metadata: Metadata = {
  title: 'Terms of Service | CareerFlow',
  description: 'Read the Terms of Service and user agreement for CareerFlow.',
  alternates: {
    canonical: '/terms',
  },
};

export default TermsPage;
