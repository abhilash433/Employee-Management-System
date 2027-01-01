'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';
import { Loader2 } from 'lucide-react';

interface RoleGuardProps {
  allowedRoles: UserRole[];
  allowPendingPasswordChange?: boolean;
  children: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  allowPendingPasswordChange = false,
  children,
}: RoleGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (user.mustChangePassword && !allowPendingPasswordChange) {
      router.replace('/change-password');
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace(user.role === 'admin' ? '/admin' : '/employee');
    }
  }, [user, loading, allowedRoles, allowPendingPasswordChange, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
          <p className="text-sm font-medium">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (user.mustChangePassword && !allowPendingPasswordChange) {
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
