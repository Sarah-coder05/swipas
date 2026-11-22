'use client';
// Preview of a press story for admins (opened from the Press tab in /admin).
import { useEffect, useState } from 'react';
import { sb } from '@/lib/admin/data';
import { PRESS_FIELDS, type PressPost } from '@/lib/press';
import { cleanHtml } from '@/lib/press-clean';
import { GwpShell } from './parts';
import { GwpStory } from './Story';
import { Loader } from '../Loader';

export function PressPreview() {
  const [state, setState] = useState<{ post: PressPost; draft: boolean; more: PressPost[] } | 'loading' | 'denied' | 'missing'>('loading');
  useEffect(() => {
    const id = Number(new URLSearchParams(location.search).get('id'));
    (async () => {
      const { data: s } = await sb().auth.getSession();
      if (!s.session) { setState('denied'); return; }
      const [one, rest] = await Promise.all([
        sb().from('press_posts').select(PRESS_FIELDS + ',id,status').eq('id', id).maybeSingle(),
        sb().from('press_posts').select(PRESS_FIELDS).eq('status', 'published').neq('id', id).order('published_at', { ascending: false }).limit(3),
      ]);
      if (!one.data) { setState('missing'); return; }
      const row = one.data as unknown as PressPost & { status: string };
      setState({ post: { ...row, body: cleanHtml(row.body) }, draft: row.status !== 'published', more: (rest.data ?? []) as unknown as PressPost[] });
    })();
  }, []);

  if (state === 'loading') return <Loader ready={false} />;
  if (typeof state === 'string') {
    const msg = { denied: 'Sign in at swipas.com/admin first, then open the preview again.', missing: 'This story was not found. It may have been deleted.' }[state];
    return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'var(--font-body, system-ui)' }}><p>{msg}</p></main>;
  }
  return (
    <>
      <div role="status" style={{ position: 'sticky', top: 0, zIndex: 100, background: '#191c1f', color: '#fff', padding: '10px 16px', textAlign: 'center', fontSize: 14 }}>
        Preview{state.draft ? ' · Draft, not visible to the public yet' : ' · Published'}
      </div>
      <GwpShell><GwpStory post={state.post} more={state.more} /></GwpShell>
    </>
  );
}
