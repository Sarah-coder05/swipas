'use client';
// Press tab: write, preview, publish and unpublish the stories on www.swipas.com/press.
// Press editors write drafts and submit them for review; only super admins publish, and only
// they can change or delete a live story. The database enforces this too (press-roles.sql).
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { errText, fmtDay, sb, type Admin, type PressRow } from '@/lib/admin/data';
import { PRESS_TAGS, RESERVED_SLUGS, slugify } from '@/lib/press';
import { plainText, toHtml } from '@/lib/press-html';
import { RichText } from './RichText';
import { Icon, type ShowToast } from './ui';
import { LoadingBlock, LogoSpin } from '../LogoSpin';

type Props = { me: Admin; team: Admin[]; posts: PressRow[] | null; reload: () => void; toast: ShowToast };
type Draft = Pick<PressRow, 'title' | 'slug' | 'tag' | 'dek' | 'body' | 'quote' | 'quote_by' | 'cover_url'> & { date: string };

const MAX_COVER = 5 * 1024 * 1024;
const blank: Draft = { title: '', slug: '', tag: 'Product', dek: '', body: '', quote: '', quote_by: '', cover_url: null, date: '' };
/** Lagos calendar day of a timestamp, for the date picker. */
const dayOf = (t: string | null) => (t ? new Date(new Date(t).getTime() + 3600e3).toISOString().slice(0, 10) : '');
const toDraft = (p: PressRow): Draft => ({ title: p.title, slug: p.slug, tag: p.tag, dek: p.dek, body: p.body ? toHtml(p.body) : '', quote: p.quote, quote_by: p.quote_by, cover_url: p.cover_url, date: dayOf(p.published_at) });

/** Tell the website to show the change right away (otherwise it updates within 10 minutes). */
async function refreshSite() {
  return post('/api/admin/press-revalidate');
}
/** Emails the super admins that a story is waiting for review. */
async function notifyReview(id: number) {
  return post('/api/admin/press-submitted', { id });
}
async function post(url: string, body?: object) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return false;
  const res = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  return !!res?.ok;
}

const STATUS: Record<PressRow['status'], { label: string; cls: string; order: number }> = {
  review: { label: 'Waiting for review', cls: 'role review', order: 0 },
  draft: { label: 'Draft', cls: 'role', order: 1 },
  published: { label: 'Published', cls: 'role super', order: 2 },
};

export function Press({ me, team, posts, reload, toast }: Props) {
  const isSuper = me.role === 'super_admin';
  const [editing, setEditing] = useState<PressRow | 'new' | null>(null);
  const [q, setQ] = useState('');
  const all = useMemo(() => posts ?? [], [posts]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all
      .filter((p) => !t || p.title.toLowerCase().includes(t) || p.slug.includes(t))
      .sort((a, b) => STATUS[a.status].order - STATUS[b.status].order || Date.parse(b.published_at ?? b.updated_at) - Date.parse(a.published_at ?? a.updated_at));
  }, [all, q]);
  // Press editors only see themselves on the team, so anyone else shows as "a teammate".
  const nameOf = (e: string | null) => (e === me.email ? 'you' : team.find((a) => a.email === e)?.name ?? 'a teammate');

  if (editing) {
    const current = editing === 'new' ? null : all.find((p) => p.id === editing.id) ?? editing;
    return <Editor key={current?.id ?? 'new'} me={me} nameOf={nameOf} post={current} taken={all.filter((p) => p.id !== current?.id).map((p) => p.slug)} reload={reload} toast={toast} close={() => setEditing(null)} onCreated={(p) => setEditing(p)} />;
  }

  const count = (s: PressRow['status']) => all.filter((p) => p.status === s).length;
  const waiting = count('review');
  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <h1>Press</h1>
          <p>Stories on <a href="/press" target="_blank" rel="noopener">swipas.com/press</a>. {isSuper
            ? (waiting ? <b>{waiting === 1 ? '1 story is' : `${waiting} stories are`} waiting for your review.</b> : 'Press editors send stories here for you to review and publish.')
            : 'Write a story and send it for review. A super admin publishes it.'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon n="plus" />New story</button>
      </header>

      <section className="statrow" aria-label="Press numbers">
        <div className="stat"><span className="k">Waiting for review</span><span className="v">{posts ? waiting : '–'}</span></div>
        <div className="stat"><span className="k">Drafts</span><span className="v">{posts ? count('draft') : '–'}</span></div>
        <div className="stat"><span className="k">Published</span><span className="v">{posts ? count('published') : '–'}</span></div>
      </section>

      <section className="tools" aria-label="Search">
        <div className="field grow">
          <label htmlFor="pq">Search</label>
          <div className="search"><Icon n="search" /><input className="input" id="pq" type="search" placeholder="Title" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
      </section>

      {!posts ? <div className="list"><LoadingBlock text="Loading stories" /></div> : list.length === 0 ? (
        <div className="list"><div className="state">
          <h2>{all.length ? 'Nothing matches' : 'No stories yet'}</h2>
          {!all.length && <p className="caption">If you expected stories here, run supabase/press-setup.sql in the Supabase SQL Editor first.</p>}
        </div></div>
      ) : (
        <div className="tablewrap">
          <table className="tbl">
            <thead><tr><th>Title</th><th>Tag</th><th>Status</th><th>Date</th><th>Last edit</th><th><span className="vh">Actions</span></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="nm2"><button className="btn-link" style={{ fontSize: 16, textAlign: 'left' }} onClick={() => setEditing(p)}>{p.title}</button></td>
                  <td>{p.tag}</td>
                  <td><span className={STATUS[p.status].cls}>{STATUS[p.status].label}</span></td>
                  <td className="num">{p.published_at ? fmtDay(p.published_at) : '–'}</td>
                  <td className="caption">{fmtDay(p.updated_at)} by {nameOf(p.updated_by)}</td>
                  <td className="act">
                    <span className="actions" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm btn-ghost" onClick={() => setEditing(p)}>{!isSuper && p.status === 'published' ? 'Open' : isSuper && p.status === 'review' ? 'Review' : 'Edit'}</button>
                      {p.status === 'published'
                        ? <a className="btn-link" href={'/press/' + p.slug} target="_blank" rel="noopener">View</a>
                        : <a className="btn-link" href={'/press/preview?id=' + p.id} target="_blank" rel="noopener">Preview</a>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function Editor({ me, nameOf, post, taken, reload, toast, close, onCreated }: { me: Admin; nameOf: (e: string | null) => string; post: PressRow | null; taken: string[]; reload: () => void; toast: ShowToast; close: () => void; onCreated: (p: PressRow) => void }) {
  const start = useMemo(() => (post ? toDraft(post) : blank), [post]);
  const [d, setD] = useState<Draft>(start);
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const published = post?.status === 'published';
  const inReview = post?.status === 'review';
  const isSuper = me.role === 'super_admin';
  // Press editors can open a live story but not change it.
  const locked = published && !isSuper;
  const dirty = JSON.stringify(d) !== JSON.stringify(start);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setTitle = (v: string) => setD((x) => ({ ...x, title: v, slug: slugTouched ? x.slug : slugify(v) }));

  function problem(): string {
    if (!d.title.trim()) return 'Add a title.';
    if (!d.slug) return 'Add a web address.';
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) return 'The web address can only use lowercase letters, numbers and single dashes.';
    if (RESERVED_SLUGS.includes(d.slug) || taken.includes(d.slug)) return 'Another story already uses that web address. Change it a little.';
    return '';
  }

  async function save(status: PressRow['status']) {
    const p = problem();
    if (status !== 'draft' && !plainText(d.body)) { setErr(status === 'review' ? 'Write the story before sending it for review.' : 'Write the story before publishing it.'); return; }
    if (p) { setErr(p); return; }
    if (d.body.length > 20000) { setErr('The story is too long. Split it into two stories or shorten it.'); return; }
    setBusy(true); setErr('');
    const row = {
      title: d.title.trim(), slug: d.slug, tag: d.tag, dek: d.dek.trim(), body: d.body.trim(), quote: d.quote.trim(), quote_by: d.quote_by.trim(), cover_url: d.cover_url, status,
      // Keep the chosen date; with no date, the database stamps the moment it is first published.
      published_at: d.date ? d.date + 'T09:00:00+01:00' : status !== 'published' ? null : post?.published_at ?? null,
    };
    const res = post
      ? await sb().from('press_posts').update(row).eq('id', post.id).select().single()
      : await sb().from('press_posts').insert(row).select().single();
    setBusy(false);
    if (res.error) { setErr(errText(res.error.message)); return; }
    const saved = res.data as PressRow;
    const touchesSite = status === 'published' || published;
    const refreshed = touchesSite ? await refreshSite() : true;
    reload();
    if (!post) onCreated(saved);
    else setD(toDraft(saved));
    if (status === 'review' && !inReview) {
      const told = await notifyReview(saved.id);
      toast(isSuper ? 'Marked as waiting for review' : told ? 'Sent for review. The super admins have been emailed.' : 'Sent for review. The email to the super admins did not send, so let them know.');
      return;
    }
    const what = status === 'published' ? (published ? 'Changes are live' : 'Published')
      : published ? 'Unpublished. It is a draft again'
      : status === 'review' ? 'Changes saved'
      : inReview ? (isSuper ? 'Sent back to draft' : 'Moved back to draft') : 'Draft saved';
    toast(refreshed ? what : what + '. The website may take up to 10 minutes to update.');
  }

  async function remove() {
    if (!post) return;
    setBusy(true);
    const { error } = await sb().from('press_posts').delete().eq('id', post.id);
    setBusy(false); setConfirmDel(false);
    if (error) { setErr(errText(error.message)); return; }
    if (published) await refreshSite();
    reload(); close(); toast(`“${post.title}” deleted`);
  }

  /** Puts a picture in the "press" storage bucket and returns its public address. */
  async function putImage(f: File): Promise<string | null> {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setErr('Use a JPG, PNG or WebP image.'); return null; }
    if (f.size > MAX_COVER) { setErr('That image is over 5 MB. Use a smaller one.'); return null; }
    setErr('');
    const path = `${Date.now()}-${(d.slug || 'story').slice(0, 40)}.${f.type.split('/')[1].replace('jpeg', 'jpg')}`;
    const { error } = await sb().storage.from('press').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
    if (error) { setErr('The image did not upload. ' + (error.message.includes('row-level') ? 'Run supabase/press-setup.sql first.' : 'Try again.')); return null; }
    return sb().storage.from('press').getPublicUrl(path).data.publicUrl;
  }
  async function upload(f: File | undefined) {
    if (fileRef.current) fileRef.current.value = '';
    if (!f) return;
    setUploading(true);
    const url = await putImage(f);
    setUploading(false);
    if (url) set('cover_url', url);
  }

  function back() {
    if (dirty && !confirm('Leave without saving? Your changes will be lost.')) return;
    close();
  }

  const onSubmit = (e: FormEvent) => { e.preventDefault(); if (!locked) void save(post?.status ?? 'draft'); };
  const text = plainText(d.body);
  const words = text ? text.split(' ').length : 0;

  return (
    <main className="wrap">
      <header className="top">
        <div className="intro">
          <button className="btn-link" onClick={back}>← All stories</button>
          <h1>{post ? 'Edit story' : 'New story'}</h1>
          <p>{published ? <>Live at <a href={'/press/' + post!.slug} target="_blank" rel="noopener">swipas.com/press/{post!.slug}</a>. {locked ? 'Only a super admin can change a live story.' : 'Saving updates the live story.'}</>
            : inReview ? (isSuper ? <>Sent for review by <b>{nameOf(post!.updated_by)}</b>. Read it, then publish it or send it back to draft.</> : 'Waiting for a super admin to review. You can still make changes.')
            : isSuper ? 'Draft. Only the press team can see it until you publish.' : 'Draft. When it’s ready, send it for review and a super admin will publish it.'}</p>
        </div>
        <div className="actions">
          {post && <a className="btn btn-ghost" href={'/press/preview?id=' + post.id} target="_blank" rel="noopener" title={dirty ? 'Save first to preview your latest changes' : undefined}>Preview</a>}
          {locked ? null : published ? (
            <>
              <button className="btn btn-ghost" disabled={busy} onClick={() => save('draft')}>Unpublish</button>
              <button className="btn btn-primary" disabled={busy || !dirty} onClick={() => save('published')}>{busy ? <><LogoSpin size={18} />Saving</> : 'Update live story'}</button>
            </>
          ) : inReview ? (
            <>
              <button className="btn btn-ghost" disabled={busy} onClick={() => save('draft')}>{isSuper ? 'Send back to draft' : 'Move back to draft'}</button>
              {(dirty || !isSuper) && <button className={'btn ' + (isSuper ? 'btn-ghost' : 'btn-primary')} disabled={busy || !dirty} onClick={() => save('review')}>{busy ? <><LogoSpin size={18} />Saving</> : 'Save changes'}</button>}
              {isSuper && <button className="btn btn-primary" disabled={busy} onClick={() => save('published')}>Approve and publish</button>}
            </>
          ) : (
            <>
              <button className="btn btn-ghost" disabled={busy || (!!post && !dirty)} onClick={() => save('draft')}>{busy ? <><LogoSpin size={18} />Saving</> : 'Save draft'}</button>
              {isSuper
                ? <button className="btn btn-primary" disabled={busy} onClick={() => save('published')}>Publish</button>
                : <button className="btn btn-primary" disabled={busy} onClick={() => save('review')}>Send for review</button>}
            </>
          )}
        </div>
      </header>

      {err && <p className="note-err" role="alert">{err}</p>}

      <form className="card" onSubmit={onSubmit} noValidate style={{ gap: 20 }}>
        <fieldset disabled={locked} style={{ all: 'unset', display: 'grid', gap: 20 }}>
        <div className="field">
          <label htmlFor="ptitle">Title</label>
          <input className="input" id="ptitle" value={d.title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="Swipas opens its waitlist in Abuja" style={{ fontSize: 20 }} />
        </div>
        <div className="tools" style={{ alignItems: 'flex-end' }}>
          <div className="field grow">
            <label htmlFor="pslug">Web address</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="caption" style={{ whiteSpace: 'nowrap' }}>swipas.com/press/</span>
              <input className="input" id="pslug" value={d.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }} onBlur={() => set('slug', slugify(d.slug))} maxLength={80} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="ptag">Tag</label>
            <select className="select" id="ptag" value={d.tag} onChange={(e) => set('tag', e.target.value)}>
              {PRESS_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pdate">Date shown</label>
            <input className="input" id="pdate" type="date" value={d.date} onChange={(e) => set('date', e.target.value)} />
          </div>
        </div>
        {published && post && d.slug !== post.slug && <p className="caption" style={{ margin: 0 }}>Changing the web address breaks links people have already shared.</p>}
        <p className="caption" style={{ margin: '-8px 0 0' }}>Leave the date empty to use the day you publish.</p>

        <div className="field">
          <label>Cover image</label>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            {d.cover_url
              ? <img src={d.cover_url} alt="Cover" style={{ width: 240, aspectRatio: '16/10', objectFit: 'cover', borderRadius: 12, border: '1px solid var(--light-cream)' }} />
              : <div className="caption" style={{ width: 240, aspectRatio: '16/10', borderRadius: 12, border: '1px dashed var(--charcoal-40)', display: 'grid', placeItems: 'center', textAlign: 'center', padding: 12 }}>No image. The tag’s icon is shown instead.</div>}
            <div className="actions">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="vh" id="pcover" onChange={(e) => upload(e.target.files?.[0])} />
              <button type="button" className="btn btn-ghost" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? <><LogoSpin size={18} />Uploading</> : d.cover_url ? 'Change image' : 'Upload image'}</button>
              {d.cover_url && <button type="button" className="btn-link danger" onClick={() => set('cover_url', null)}>Remove</button>}
            </div>
          </div>
          <span className="caption">Wide images work best (16:10). JPG, PNG or WebP, up to 5 MB.</span>
        </div>

        <div className="field">
          <label htmlFor="pdek">Summary</label>
          <textarea className="textarea" id="pdek" rows={2} value={d.dek} onChange={(e) => set('dek', e.target.value)} maxLength={300} placeholder="One or two sentences. Shown big at the top of the story and in Google and link previews." />
        </div>
        <div className="field">
          <label htmlFor="pbody">Story</label>
          <RichText id="pbody" value={d.body} onChange={(v) => set('body', v)} uploadImage={putImage} placeholder="Start writing the story…" readOnly={locked} />
          <span className="caption">{words} words{d.body.length > 18000 ? ` · ${Math.round(d.body.length / 200)}% of the maximum length` : ''}. The quote below appears after the first paragraph.</span>
        </div>
        <div className="tools" style={{ alignItems: 'flex-start' }}>
          <div className="field grow" style={{ flexBasis: 420 }}>
            <label htmlFor="pquote">Quote (optional)</label>
            <textarea className="textarea" id="pquote" rows={2} value={d.quote} onChange={(e) => set('quote', e.target.value)} maxLength={400} placeholder="Without quotation marks" />
          </div>
          <div className="field grow">
            <label htmlFor="pqby">Quote by</label>
            <input className="input" id="pqby" value={d.quote_by} onChange={(e) => set('quote_by', e.target.value)} maxLength={100} placeholder="Founder, Swipas" />
          </div>
        </div>
        </fieldset>
      </form>

      {post && !locked && (
        <section className="card" style={{ marginTop: 24 }} aria-label="Delete story">
          {confirmDel ? (
            <span className="actions"><span className="caption">Delete “{post.title}” for good? This can’t be undone.</span>
              <button className="btn btn-sm btn-danger" disabled={busy} onClick={remove}>Delete</button>
              <button className="btn btn-sm btn-ghost" onClick={() => setConfirmDel(false)}>Cancel</button>
            </span>
          ) : <span><button className="btn-link danger" onClick={() => setConfirmDel(true)}>Delete this story</button></span>}
        </section>
      )}
    </main>
  );
}
