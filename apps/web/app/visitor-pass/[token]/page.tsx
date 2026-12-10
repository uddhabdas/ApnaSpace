'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';

export default function VisitorPassPage() {
  const params = useParams();
  const token = params.token as string;
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    (async () => {
      const res = await apiFetch<Record<string, unknown>>(`/public/visitor-pass/${token}`);
      if (res.success && res.data) setData(res.data);
      else setError(res.error?.message || 'Invalid pass');
    })();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center">
        <h1 className="text-lg font-bold text-slate-900">Visitor Gate Pass</h1>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {data && (
          <div className="mt-4 space-y-2 text-left text-sm">
            <p>
              <span className="text-slate-500">Name:</span> {String(data.name)}
            </p>
            <p>
              <span className="text-slate-500">Status:</span> {String(data.status)}
            </p>
            <p className="text-xs text-slate-400 break-all">Token: {token}</p>
            <p className="text-xs text-slate-500 pt-2">
              Show this QR at the gate. Staff scans via Operations → Visitors check-in.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}