'use client';

import { useEffect } from 'react';
import { getApiBaseUrl } from '@/lib/api';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) output[i] = raw.charCodeAt(i);
  return output;
}

export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    void navigator.serviceWorker.register('/pwa-sw.js').catch(() => {});

    const askPush = async () => {
      if (!('PushManager' in window) || Notification.permission === 'denied') return;
      const token = localStorage.getItem('apnaspace_access_token');
      if (!token) return;

      const keyRes = await fetch(`${getApiBaseUrl()}/push/vapid-public-key`);
      const keyJson = await keyRes.json();
      const publicKey = keyJson?.data?.publicKey as string | null;
      if (!publicKey) return;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const json = sub.toJSON();
      await fetch(`${getApiBaseUrl()}/push/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });
    };

    void askPush();
  }, []);

  return null;
}