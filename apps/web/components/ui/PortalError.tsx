'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function PortalError({
  portalName,
  error,
  reset,
}: {
  portalName: string;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm space-y-4">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{portalName} Error</h2>
          <p className="text-xs text-slate-500 mt-1">
            {error.message || 'An unexpected error occurred while loading this view.'}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      </div>
    </div>
  );
}
