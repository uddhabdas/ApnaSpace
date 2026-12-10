'use client';

import { Suspense } from 'react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { LoginForm } from '@/components/auth/LoginForm';
import { Loader2 } from 'lucide-react';

function LoginFallback() {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#1F4B99] mb-3" />
      <p className="text-xs font-medium text-slate-500">Loading…</p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout
      title="Sign in"
      subtitle="Use the mobile number or email your PG registered for you—or your owner account."
      backHref="/"
      backLabel="Back to Home"
    >
      <AuthCard>
        <Suspense fallback={<LoginFallback />}>
          <LoginForm />
        </Suspense>
      </AuthCard>
    </AuthLayout>
  );
}
