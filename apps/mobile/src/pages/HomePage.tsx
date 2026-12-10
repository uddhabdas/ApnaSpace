import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';

type ResidentMe = {
  profile?: { fullName?: string };
  mobile?: string;
};

type Stay = {
  status?: string;
  bed?: { label?: string };
  property?: { name?: string };
};

type Invoice = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  dueDate?: string;
};

export function HomePage() {
  const [resident, setResident] = useState<ResidentMe | null>(null);
  const [stay, setStay] = useState<Stay | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    void (async () => {
      const [me, stayRes, inv] = await Promise.all([
        apiFetch<ResidentMe>('/residents/me'),
        apiFetch<Stay>('/residents/me/stay'),
        apiFetch<Invoice[]>('/residents/me/invoices'),
      ]);
      if (me.success) setResident(me.data);
      if (stayRes.success) setStay(stayRes.data);
      if (inv.success) setInvoices(inv.data.slice(0, 3));
    })();
  }, []);

  const name = resident?.profile?.fullName ?? 'Resident';
  const openDue = invoices.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED');

  return (
    <div className="screen">
      <div className="hero">
        <h1>Hi, {name.split(' ')[0]}</h1>
        <p style={{ margin: 0, opacity: 0.9, fontSize: '0.875rem' }}>
          {stay?.property?.name ?? 'Your PG'} · {stay?.bed?.label ?? stay?.status ?? '—'}
        </p>
      </div>

      {openDue.length > 0 ? (
        <div className="card">
          <strong>Due invoices</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.875rem' }}>
            {openDue.map((i) => (
              <li key={i.id}>
                {i.number} — ₹{(i.totalPaise / 100).toLocaleString('en-IN')}
              </li>
            ))}
          </ul>
          <Link to="/invoices" style={{ fontSize: '0.8125rem', color: 'var(--brand)' }}>
            View all bills →
          </Link>
        </div>
      ) : (
        <div className="card">
          <strong>All caught up</strong>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            No open invoices right now.
          </p>
        </div>
      )}

      <div className="card">
        <strong>Quick links</strong>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
          <Link to="/invoices" className="btn" style={{ background: '#eff6ff', color: 'var(--brand)' }}>
            Pay rent
          </Link>
          <Link to="/community" className="btn" style={{ background: '#f1f5f9' }}>
            Community
          </Link>
        </div>
      </div>
    </div>
  );
}