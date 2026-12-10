import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

type Post = {
  id: string;
  title: string;
  body: string;
  kind: string;
  pollOptions?: { key: string; label: string }[] | null;
  pollTallies?: Record<string, number>;
};

export function CommunityPage() {
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    void (async () => {
      const res = await apiFetch<Post[]>('/community/posts');
      if (res.success) setPosts(res.data);
    })();
  }, []);

  async function vote(postId: string, optionKey: string) {
    const res = await apiFetch<Post[]>(`/community/posts/${postId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionKey }),
    });
    if (res.success) setPosts(res.data);
  }

  return (
    <div className="screen">
      <h1 style={{ fontSize: '1.25rem', margin: '0 0 12px' }}>Community</h1>
      {posts.length === 0 ? (
        <p className="muted">No announcements yet from your property.</p>
      ) : (
        posts.map((p) => (
          <article key={p.id} className="card">
            <strong>{p.title}</strong>
            <p className="muted" style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>
              {p.body}
            </p>
            {p.kind === 'POLL' && p.pollOptions ? (
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {p.pollOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => vote(p.id, opt.key)}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '6px 10px',
                      background: '#fff',
                      fontSize: '0.75rem',
                    }}
                  >
                    {opt.label}
                    {p.pollTallies?.[opt.key] != null ? ` (${p.pollTallies[opt.key]})` : ''}
                  </button>
                ))}
              </div>
            ) : null}
          </article>
        ))
      )}
    </div>
  );
}