'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ShieldAlert, ShieldCheck, Loader2, ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';

export type PortalType = 'admin' | 'owner' | 'resident' | 'manager';

type PortalAuthGuardProps = {
  portal: PortalType;
  portalName: string;
  allowedRoles: string[];
  fallbackLoginUrl?: string;
  children: React.ReactNode;
};

type StoredUser = {
  id?: string;
  email?: string;
  mobile?: string;
  fullName?: string;
  role?: string;
  isPlatformSuperAdmin?: boolean;
};

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json);
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function PortalAuthGuard({
  portal,
  portalName,
  allowedRoles,
  fallbackLoginUrl,
  children,
}: PortalAuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(null);

  // Exclude login subroutes if any (like /admin/login)
  const isLoginPage = pathname === '/admin/login' || pathname === '/login';

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      setAuthorized(true);
      return;
    }

    const verifySession = () => {
      try {
        const token =
          typeof window !== 'undefined'
            ? localStorage.getItem('apnaspace_access_token')
            : null;
        const storedUser =
          typeof window !== 'undefined'
            ? localStorage.getItem('apnaspace_user')
            : null;

        if (!token || isJwtExpired(token)) {
          // No active token or token expired -> redirect to login immediately
          if (token && isJwtExpired(token)) {
            try {
              localStorage.removeItem('apnaspace_access_token');
            } catch {}
          }
          setAuthorized(false);
          setChecking(false);
          const targetUrl =
            fallbackLoginUrl ||
            `/login?role=${portal}&redirect=${encodeURIComponent(pathname)}`;
          router.replace(targetUrl);
          return;
        }

        // Sync cookie for SSR/middleware consistency
        try {
          document.cookie = `apnaspace_access_token=${token}; path=/; max-age=604800; SameSite=Lax`;
        } catch {
          // ignore cookie error in sandboxed environments
        }

        let userObj: StoredUser = {};
        if (storedUser) {
          try {
            userObj = JSON.parse(storedUser);
          } catch {
            userObj = {};
          }
        }

        // 1. Collect all roles (from userObj.role, apnaspace_roles, or inferred)
        const userRoles: string[] = [];
        if (userObj.role) {
          userRoles.push(userObj.role);
        }

        const storedRoles =
          typeof window !== 'undefined'
            ? localStorage.getItem('apnaspace_roles')
            : null;
        if (storedRoles) {
          try {
            const parsedRoles = JSON.parse(storedRoles);
            if (Array.isArray(parsedRoles)) {
              for (const r of parsedRoles) {
                if (typeof r === 'string' && !userRoles.includes(r)) {
                  userRoles.push(r);
                }
              }
            }
          } catch {}
        }

        // 2. Infer role if missing from profile attributes or demo accounts
        const emailLower = (userObj.email || '').toLowerCase();
        if (userObj.isPlatformSuperAdmin || emailLower.includes('admin')) {
          if (!userRoles.includes('PLATFORM_SUPER_ADMIN')) userRoles.push('PLATFORM_SUPER_ADMIN');
        } else if (emailLower.includes('owner')) {
          if (!userRoles.includes('PG_OWNER')) userRoles.push('PG_OWNER');
        } else if (emailLower.includes('manager')) {
          if (!userRoles.includes('PG_MANAGER')) userRoles.push('PG_MANAGER');
        } else if (emailLower.includes('resident') || (!userObj.email && userObj.mobile)) {
          if (!userRoles.includes('RESIDENT')) userRoles.push('RESIDENT');
        }

        // Default to RESIDENT role when visiting resident portal if role was otherwise unknown
        if (portal === 'resident' && userRoles.length === 0) {
          userRoles.push('RESIDENT');
        }

        // Persist resolved role to userObj
        if (!userObj.role && userRoles.length > 0) {
          userObj.role = userRoles[0];
          try {
            localStorage.setItem('apnaspace_user', JSON.stringify(userObj));
          } catch {}
        }
        setCurrentUser(userObj);

        // Check authorizations:
        const isSuperAdmin =
          userObj.isPlatformSuperAdmin === true ||
          userRoles.includes('PLATFORM_SUPER_ADMIN');

        if (portal === 'admin') {
          setAuthorized(isSuperAdmin);
        } else if (isSuperAdmin) {
          // Super admin is permitted to inspect owner, manager, or resident portals
          setAuthorized(true);
        } else if (portal === 'resident') {
          // Allow access if user is a RESIDENT or visiting resident portal without conflicting role
          const isResident =
            userRoles.includes('RESIDENT') ||
            emailLower.includes('resident') ||
            userRoles.length === 0;
          setAuthorized(isResident);
        } else if (userRoles.some((r) => allowedRoles.includes(r))) {
          setAuthorized(true);
        } else if (allowedRoles.length === 0) {
          setAuthorized(true);
        } else {
          setAuthorized(false);
        }
      } catch {
        setAuthorized(false);
        const targetUrl =
          fallbackLoginUrl ||
          `/login?role=${portal}&redirect=${encodeURIComponent(pathname)}`;
        router.replace(targetUrl);
      } finally {
        setChecking(false);
      }
    };

    verifySession();

    // Listen for cross-tab or in-page logout / login changes
    window.addEventListener('storage', verifySession);
    window.addEventListener('apnaspace_auth_change', verifySession);

    return () => {
      window.removeEventListener('storage', verifySession);
      window.removeEventListener('apnaspace_auth_change', verifySession);
    };
  }, [router, pathname, portal, allowedRoles, fallbackLoginUrl, isLoginPage]);

  // While verifying authentication, render a clean, high-performance loading state
  // to ensure ZERO flash of protected portal UI.
  if (checking) {
    const isDark = portal === 'admin' || portal === 'owner';
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center p-6 ${
          isDark ? 'bg-[#0F172A] text-white' : 'bg-[#F8FAFC] text-[#0F172A]'
        }`}
      >
        <div className="relative mb-5">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-xl shadow-xl ${
              portal === 'admin'
                ? 'bg-gradient-to-tr from-blue-700 to-indigo-600 text-white shadow-blue-500/25 animate-pulse'
                : portal === 'owner'
                ? 'bg-blue-600 text-white shadow-blue-500/30 animate-pulse'
                : 'bg-[#1F4B99] text-white shadow-blue-900/20 animate-pulse'
            }`}
          >
            AS
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-sm font-semibold mb-1.5">
          <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
          <span>Verifying {portalName} Access...</span>
        </div>
        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Secure session and permission check in progress
        </p>
      </div>
    );
  }

  // If unauthorized (e.g. resident trying to access admin, or unauthenticated while redirecting)
  if (!authorized) {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token')
        : null;

    // If completely unauthenticated, keep showing the redirect loader while transition finishes
    if (!token) {
      return (
        <div className="min-h-screen bg-[#0F172A] text-white flex flex-col items-center justify-center p-6">
          <Loader2 className="w-8 h-8 animate-spin text-blue-400 mb-3" />
          <p className="text-xs text-slate-300 font-medium">Redirecting to login portal...</p>
        </div>
      );
    }

    // Role Mismatch Screen (e.g., authenticated user accessing a portal they lack privileges for)
    const handleSwitchAccount = () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('apnaspace_access_token');
        localStorage.removeItem('apnaspace_refresh_token');
        localStorage.removeItem('apnaspace_user');
        localStorage.removeItem('apnaspace_roles');
        document.cookie = 'apnaspace_access_token=; path=/; max-age=0';
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        router.push(fallbackLoginUrl || `/login?role=${portal}`);
      }
    };

    const handleGoToAuthorizedPortal = () => {
      const role = currentUser?.role;
      const emailLower = (currentUser?.email || '').toLowerCase();
      if (role === 'PLATFORM_SUPER_ADMIN' || emailLower.includes('admin') || currentUser?.isPlatformSuperAdmin) {
        router.push('/admin');
      } else if (role === 'PG_OWNER' || emailLower.includes('owner')) {
        router.push('/owner');
      } else if (role === 'PG_MANAGER' || role === 'PG_STAFF' || emailLower.includes('manager')) {
        router.push('/manager');
      } else if (role === 'RESIDENT' || emailLower.includes('resident')) {
        router.push('/resident');
      } else {
        router.push('/resident');
      }
    };

    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Access Restricted</h2>
              <p className="text-xs text-slate-400">Insufficient role permissions</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-700/60 space-y-2 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-800">
              <span className="text-slate-400">Signed In Account:</span>
              <span className="font-semibold text-white">
                {currentUser?.email || currentUser?.mobile || 'Authenticated User'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-800">
              <span className="text-slate-400">Your Current Role:</span>
              <span className="font-semibold text-amber-400">
                {currentUser?.role || 'Unknown'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-400">Required Role:</span>
              <span className="font-semibold text-blue-400">
                {allowedRoles.join(' or ') || portalName}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            You do not have administrative permissions to view the <strong>{portalName}</strong> with your current role. You can navigate to your designated dashboard or sign in with an authorized account.
          </p>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleGoToAuthorizedPortal}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Go to My Dashboard ({currentUser?.role || 'Portal'})</span>
            </button>

            <button
              type="button"
              onClick={handleSwitchAccount}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700/50 font-semibold text-xs transition"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-400" />
              <span>Sign In as {portalName}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated & Authorized -> Render portal content
  return <>{children}</>;
}
