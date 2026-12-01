'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { FormField } from '@/components/auth/FormField';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { AuthSuccessMessage } from '@/components/auth/AuthSuccessMessage';
import { apiFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!identifier.trim()) {
      setErrorMessage('Please enter your email or registered mobile number');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      if (!res.success) {
        setErrorMessage(res.error?.message || 'Unable to process recovery request.');
        setLoading(false);
        return;
      }

      setSuccessMessage(
        res.data?.message ||
          'If an account is associated with this identifier, password reset instructions have been sent.'
      );
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Recover Password"
      subtitle="Enter your registered email address or phone number to reset your password"
      backHref="/login"
      backLabel="Back to Login"
    >
      <AuthCard>
        <div className="space-y-6">
          <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
          <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

          {successMessage ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                Please check your inbox or SMS for a secure password reset link. The reset link is valid for 60 minutes.
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Link
                  href="/login"
                  className="w-full py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white font-bold text-xs text-center transition"
                >
                  Return to Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSuccessMessage(null);
                    setIdentifier('');
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 text-center py-1 transition"
                >
                  Try another email / mobile
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                id="forgot-identifier"
                label="Registered Email or Mobile"
                required
                helperText="We will send a secure password reset link"
              >
                <div className="relative flex items-center rounded-xl border border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15 overflow-hidden transition-all bg-white">
                  <div className="pl-3.5 text-slate-400 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="forgot-identifier"
                    type="text"
                    autoComplete="email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@property.com or 9876543210"
                    disabled={loading}
                    className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
                  />
                </div>
              </FormField>

              <AuthSubmitButton
                label="Send Reset Instructions"
                loading={loading}
                className="mt-2"
              />

              <div className="pt-2 text-center text-xs text-slate-500">
                <span>Remembered your password? </span>
                <Link
                  href="/login"
                  className="font-bold text-[#1F4B99] hover:text-[#163875] transition"
                >
                  Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
