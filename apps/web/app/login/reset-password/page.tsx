'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { FormField } from '@/components/auth/FormField';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { AuthSuccessMessage } from '@/components/auth/AuthSuccessMessage';
import { apiFetch } from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get('token') || '';

  const [token, setToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!token.trim()) {
      setErrorMessage('Missing password reset security token. Please check your reset link.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMessage('Password must contain at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          newPassword,
        }),
      });

      if (!res.success) {
        setErrorMessage(res.error?.message || 'Invalid or expired password reset link');
        setLoading(false);
        return;
      }

      setSuccessMessage('Your password has been successfully reset! Redirecting to login...');
      setTimeout(() => {
        router.push('/login');
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred while resetting your password.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
      <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

      <form onSubmit={handleSubmit} className="space-y-4">
        {!urlToken && (
          <FormField
            id="reset-token"
            label="Security Reset Token"
            required
            helperText="Paste the token received in your reset email or SMS"
          >
            <input
              id="reset-token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="e.g. 7f3b890a..."
              className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20"
            />
          </FormField>
        )}

        <FormField id="new-password" label="New Password" required>
          <PasswordInput
            id="new-password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="At least 8 characters"
            disabled={loading}
            autoComplete="new-password"
          />
          <PasswordStrengthIndicator password={newPassword} />
        </FormField>

        <FormField id="confirm-password" label="Confirm New Password" required>
          <PasswordInput
            id="confirm-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter password"
            disabled={loading}
            autoComplete="new-password"
          />
        </FormField>

        <AuthSubmitButton
          label="Update Password &amp; Sign In"
          loading={loading}
          className="mt-2"
        />

        <div className="pt-2 text-center text-xs text-slate-500">
          <span>Remember your old password? </span>
          <Link
            href="/login"
            className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
          >
            Back to Sign In
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Create New Password"
      subtitle="Ensure your account is protected with a strong, unique password"
      backHref="/login"
      backLabel="Back to Login"
    >
      <AuthCard>
        <Suspense
          fallback={
            <div className="p-8 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1F4B99] mb-2" />
              <p className="text-xs">Loading reset form...</p>
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </AuthCard>
    </AuthLayout>
  );
}
