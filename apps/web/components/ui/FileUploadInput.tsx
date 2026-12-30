'use client';

import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface FileUploadInputProps {
  folder: 'kyc' | 'properties' | 'logos' | 'agreements' | 'general';
  label: string;
  accept?: string;
  value?: string;
  onUploaded: (url: string, key: string) => void;
}

export function FileUploadInput({
  folder,
  label,
  accept = 'image/jpeg,image/png,image/webp,application/pdf',
  value,
  onUploaded,
}: FileUploadInputProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setDone(false);

    try {
      const presign = await apiFetch<{
        success: boolean;
        data: { mode: 's3' | 'local'; key: string; uploadUrl: string; publicUrl: string };
      }>('/storage/presign-upload', {
        method: 'POST',
        body: JSON.stringify({
          folder,
          filename: file.name,
          contentType: file.type || 'image/jpeg',
        }),
      });

      if (!presign.success || !presign.data?.data) {
        throw new Error(presign.error?.message || 'Failed to prepare upload');
      }

      const { mode, key, uploadUrl, publicUrl } = presign.data.data;

      if (mode === 's3') {
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (!putRes.ok) throw new Error('S3 upload failed');
      } else {
        const arrayBuf = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        const putRes = await apiFetch(uploadUrl, {
          method: 'PUT',
          body: JSON.stringify({ base64 }),
        });
        if (!putRes.success) throw new Error(putRes.error?.message || 'Local upload failed');
      }

      onUploaded(publicUrl, key);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex items-center gap-3">
        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition">
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          ) : (
            <UploadCloud className="w-4 h-4 text-blue-600" />
          )}
          <span>{uploading ? 'Uploading...' : 'Choose File'}</span>
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
        {done && (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
          </span>
        )}
        {value && !done && (
          <span className="text-[11px] text-slate-400 truncate max-w-[220px]">{value}</span>
        )}
      </div>
      {error && (
        <p className="inline-flex items-center gap-1 text-xs text-red-600">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      )}
    </div>
  );
}
