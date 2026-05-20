import React from 'react';
import { getCurrentUser } from '../../lib/auth';
import AdminLayoutClient from './AdminLayoutClient';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // Redundant check (middleware already blocks), but good for types and edge cases
  if (!user || !['admin', 'superadmin'].includes(user.role)) {
    redirect('/login');
  }

  return (
    <AdminLayoutClient user={user}>
      {children}
    </AdminLayoutClient>
  );
}
