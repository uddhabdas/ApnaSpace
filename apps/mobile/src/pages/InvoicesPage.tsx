import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

type Invoice = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate?: string;
};

export function InvoicesPage() {
  const [items, setItems] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const res = await apiFetch<Invoice[]>('/residents/me/invoices');
      if (res.success) setItems(res.data);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="screen">
      <h1 style={{ fontSize: '1.25rem', margin: '0 0 12px' }}>Invoices</h1>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="muted">No invoices yet.</p>
      ) : (
        items.map((inv) => (
          <div key={inv.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong>{inv.number}</strong>
              <span className="muted">{inv.status}</span>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: '1.1rem', fontWeight: 700 }}>
              ₹{(inv.totalPaise / 100).toLocaleString('en-IN')}
            </p>
            {inv.dueDate ? (
              <p className="muted" style={{ margin: '4px 0 0' }}>
                Due {new Date(inv.dueDate).toLocaleDateString('en-IN')}
              </p>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}