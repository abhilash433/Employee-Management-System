'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';
import { AppShell } from '@/components/AppShell';

export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={['employee']}>
      <AppShell>{children}</AppShell>
    </RoleGuard>
  );
}
