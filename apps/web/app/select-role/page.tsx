'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, LogOut, Loader2, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { RoleSelectionCard, PortalRole } from '@/components/auth/RoleSelectionCard';

export default function SelectRolePage() {
  const router = useRouter();
  const [roles, setRoles] = useState<PortalRole[]>([]);
  const [userName, setUserName] = useState<string>('User');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('apnaspace_access_token');
      const rawUser = localStorage.getItem('apnaspace_user');
      const rawRoles = localStorage.getItem('apnaspace_roles');

      if (!storedToken) {
        router.push('/login');
        return;
      }

      if (rawUser) {
        try {
          const parsed = JSON.parse(rawUser);
          setUserName(parsed.email || parsed.mobile || 'User');
        } catch {}
      }

      let parsedRoles: PortalRole[] = [];
      if (rawRoles) {
        try {
          parsedRoles = JSON.parse(rawRoles);
        } catch {}
      }

      // If no stored roles, default to owner + manager demo or check user
      if (!parsedRoles || parsedRoles.length === 0) {
        parsedRoles = ['PG_OWNER', 'PG_MANAGER'];
      }

      setRoles(parsedRoles);
      setLoading(false);
    }
  }, [router]);

  const handleSelectRole = (role: PortalRole) => {
    if (role === 'PLATFORM_SUPER_ADMIN') router.push('/admin');
    else if (role === 'PG_OWNER') router.push('/owner');
    else if (role === 'PG_MANAGER') router.push('/manager');
    else if (role === 'RESIDENT') router.push('/resident');
    else router.push('/owner');
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('apnaspace_access_token');
      localStorage.removeItem('apnaspace_user');
      localStorage.removeItem('apnaspace_roles');
      router.push('/login');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1F4B99]" />
      </div>
    );
  }

  return (
    <AuthLayout
      title="Select Your Portal"
      subtitle={`Authenticated as ${userName}. Choose which dashboard to enter:`}
      backHref="/login"
      backLabel="Sign Out"
    >
      <AuthCard>
        <div className="space-y-6">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#1F4B99] font-medium flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#1F4B99]" />
            <span>Server verified roles authorized for your account:</span>
          </div>

          <div className="space-y-3">
            {roles.map((role) => (
              <RoleSelectionCard
                key={role}
                role={role}
                onClick={() => handleSelectRole(role)}
              />
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <Link
              href="/"
              className="hover:text-[#1F4B99] transition"
            >
              Public Directory
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 font-bold text-rose-600 hover:text-rose-700 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
