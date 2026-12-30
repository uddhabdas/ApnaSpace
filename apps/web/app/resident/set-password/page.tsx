'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthCard } from '@/components/auth/AuthCard';
import { FormField } from '@/components/auth/FormField';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { AuthSubmitButton } from '@/components/auth/AuthSubmitButton';
import { AuthErrorMessage } from '@/components/auth/AuthErrorMessage';
import { AuthSuccessMessage } from '@/components/auth/AuthSuccessMessage';

export default function ResidentSetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/auth/set-password', {
        method: 'POST',
        body: JSON.stringify({ password, confirmPassword }),
      });

      if (!res.success) {
        setErrorMessage(res.error?.message || 'Failed to save password.');
        setLoading(false);
        return;
      }

      setSuccessMessage('Password saved! Redirecting to your resident portal...');
      setTimeout(() => {
        router.push('/resident');
      }, 600);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error while setting password.');
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Set Your Password"
      subtitle="Create a password so you can sign in directly next time without waiting for an OTP"
      backHref="/resident"
      backLabel="Skip for now"
    >
      <AuthCard>
        <div className="space-y-5">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-[#0064F6] font-medium flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Welcome! Since this is your first login, please set a password for your account.</span>
          </div>

          <AuthErrorMessage message={errorMessage} onDismiss={() => setErrorMessage(null)} />
          <AuthSuccessMessage message={successMessage} onDismiss={() => setSuccessMessage(null)} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="new-password" label="New Password" required>
              <PasswordInput
                id="new-password"
                value={password}
                onChange={setPassword}
                placeholder="At least 8 characters"
                disabled={loading}
              />
            </FormField>

            <PasswordStrengthIndicator password={password} />

            <FormField id="confirm-password" label="Confirm Password" required>
              <PasswordInput
                id="confirm-password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter your password"
                disabled={loading}
              />
            </FormField>

            <AuthSubmitButton label="Save Password & Continue" loading={loading} />
          </form>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
