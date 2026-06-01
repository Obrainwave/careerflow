import React from 'react';
import { getCurrentUser } from '../../lib/auth';
import CompanyLayoutClient from './CompanyLayoutClient';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Role check: Only 'company' role is allowed
  if (!user || user.role !== 'company') {
    redirect('/login?error=access_denied');
  }

  return (
    <CompanyLayoutClient user={user}>
      {children}
    </CompanyLayoutClient>
  );
}
