'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { AppShell } from '@/components/AppShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}
