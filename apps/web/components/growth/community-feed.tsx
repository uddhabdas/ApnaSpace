'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Post = {
  id: string;
  kind: string;
  title: string;
  body: string;
  pinned: boolean;
  pollOptions?: { key: string; label: string }[] | null;
  pollTallies?: Record<string, number>;
};

export function CommunityFeed({ canPost }: { canPost?: boolean }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const load = useCallback(async () => {
    const res = await apiFetch<Post[]>('/community/posts');
    if (res.success) setPosts(res.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createPost(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/community/posts', {
      method: 'POST',
      body: JSON.stringify({ kind: 'ANNOUNCEMENT', title, body }),
    });
    setTitle('');
    setBody('');
    await load();
  }

  async function vote(postId: string, optionKey: string) {
    await apiFetch(`/community/posts/${postId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionKey }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      {canPost ? (
        <form onSubmit={createPost} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Post announcement</h2>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Title"
            className="w-full rounded-xl border px-3 py-2 text-sm"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={3}
            placeholder="Message for residents"
            className="w-full rounded-xl border px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white">
            Publish
          </button>
        </form>
      ) : null}

      <ul className="space-y-4">
        {posts.map((post) => (
          <li key={post.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-subtle">
            {post.pinned ? (
              <span className="text-[10px] font-bold uppercase text-amber-600">Pinned</span>
            ) : null}
            <h3 className="font-bold text-slate-900">{post.title}</h3>
            <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap">{post.body}</p>
            {post.kind === 'POLL' && post.pollOptions ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {post.pollOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => vote(post.id, opt.key)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                  >
                    {opt.label}
                    {post.pollTallies?.[opt.key] ? ` (${post.pollTallies[opt.key]})` : ''}
                  </button>
                ))}
              </div>
            ) : null}
          </li>
        ))}
        {!posts.length ? <li className="text-sm text-slate-500">No community posts yet.</li> : null}
      </ul>
    </div>
  );
}