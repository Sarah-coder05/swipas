'use client';
// A single press story, e.g. /press/escrow
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { GwpHead, GwpPh } from './parts';
import { GwpStoryCard } from './Pages';
import { GWP_BODIES, GWP_NEWS } from '@/lib/pages-data';

export function GwpStory({ id }: { id: string }) {
  const idx = Math.max(0, GWP_NEWS.findIndex((n) => n[5] === id));
  const [d, t, tag, ic, c, sid] = GWP_NEWS[idx];
  const B = GWP_BODIES[sid] || GWP_BODIES['news-waitlist'];
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => { setUrl(location.href); }, []);
  const copy = () => { void navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const rest = GWP_NEWS.filter((_, i) => i !== idx).slice(0, 3);
  const mins = Math.max(1, Math.round((B.dek + B.p.join(' ') + B.quote[0]).split(' ').length / 200));
  const u = encodeURIComponent(url), tx = encodeURIComponent(t);
  return (
    <>
      <GwpHead look="press" noStack title={t} pre={<Link className="gwp-back" href="/press"><i className="ph-bold ph-arrow-left"></i>All news</Link>}>
        <div className="gwp-art-meta">
          <span className="gwp-story-tag" style={{ background: c }}><i className={'ph-fill ph-' + ic}></i>{tag}</span>
          <time>{d}</time><span>·</span><span>{mins} min read</span>
        </div>
      </GwpHead>
      <div className="gwp-wrap">
        <div className="gwp-art-cover"><GwpPh bg={B.q} icon={ic} color={c} /></div>
        <div className="gwp-art">
          <div className="gwp-share" aria-label="Share">
            <button onClick={copy} title={copied ? 'Copied' : 'Copy link'} aria-label="Copy link"><i className={'ph ph-' + (copied ? 'check' : 'link')}></i></button>
            <a href={'https://twitter.com/intent/tweet?text=' + tx + '&url=' + u} target="_blank" rel="noopener noreferrer" aria-label="Share on X"><i className="ph ph-x-logo"></i></a>
            <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + u} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn"><i className="ph ph-linkedin-logo"></i></a>
            <a href={'https://wa.me/?text=' + tx + '%20' + u} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp"><i className="ph ph-whatsapp-logo"></i></a>
          </div>
          <article className="gwp-art-body" style={{ '--q': B.q } as CSSProperties}>
            <p className="dek">{B.dek}</p>
            <p>{B.p[0]}</p>
            <blockquote><p>“{B.quote[0]}”</p><cite>{B.quote[1]}</cite></blockquote>
            {B.p.slice(1).map((x) => <p key={x}>{x}</p>)}
          </article>
          <aside className="gwp-art-aside">
            <h5>Writing about Swipas?</h5>
            <p>Get quotes, images and background from our press team.</p>
            <a href="mailto:support@swipas.com">support@swipas.com</a>
          </aside>
        </div>
      </div>
      <section className="gwp-sec" style={{ borderTop: '1px solid var(--hairline-light)' }}><div className="gwp-wrap">
        <div className="gwp-news-head"><h2 className="gwp-h2" style={{ margin: 0 }}>More news</h2></div>
        <div className="gwp-news">{rest.map((n) => <GwpStoryCard key={n[5]} n={n} />)}</div>
      </div></section>
    </>
  );
}
