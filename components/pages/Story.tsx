'use client';
// A single press story, e.g. /press/escrow
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { GwpHead, GwpPh } from './parts';
import { GwpStoryCard } from './Pages';
import { useT } from '@/lib/i18n';

export function GwpStory({ id }: { id: string }) {
  const T = useT(), N = T.content.news, t = T.press;
  const idx = Math.max(0, N.findIndex((n) => n[5] === id));
  const [d, title, tag, ic, c, sid] = N[idx];
  const B = T.content.bodies[sid] || T.content.bodies['news-waitlist'];
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => { setUrl(location.href); }, []);
  const copy = () => { void navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const rest = N.filter((_, i) => i !== idx).slice(0, 3);
  // ~200 words a minute (Chinese has no spaces, so count ~400 characters a minute there).
  const all = B.dek + B.p.join(' ') + B.quote[0];
  const words = /[一-鿿]/.test(all) ? all.length / 2 : all.split(' ').length;
  const mins = Math.max(1, Math.round(words / 200));
  const u = encodeURIComponent(url), tx = encodeURIComponent(title);
  return (
    <>
      <GwpHead look="press" noStack title={title} pre={<Link className="gwp-back" href="/press"><i className="ph-bold ph-arrow-left"></i>{T.common.allNews}</Link>}>
        <div className="gwp-art-meta">
          <span className="gwp-story-tag" style={{ background: c }}><i className={'ph-fill ph-' + ic}></i>{tag}</span>
          <time>{d}</time><span>·</span><span>{T.common.minRead(mins)}</span>
        </div>
      </GwpHead>
      <div className="gwp-wrap">
        <div className="gwp-art-cover"><GwpPh bg={B.q} icon={ic} color={c} /></div>
        <div className="gwp-art">
          <div className="gwp-share" aria-label={t.share}>
            <button onClick={copy} title={copied ? t.copied : t.copyLink} aria-label={t.copyLink}><i className={'ph ph-' + (copied ? 'check' : 'link')}></i></button>
            <a href={'https://twitter.com/intent/tweet?text=' + tx + '&url=' + u + '&via=Swipas_24hr'} target="_blank" rel="noopener noreferrer" aria-label={t.shareX}><i className="ph ph-x-logo"></i></a>
            <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + u} target="_blank" rel="noopener noreferrer" aria-label={t.shareLi}><i className="ph ph-linkedin-logo"></i></a>
            <a href={'https://wa.me/?text=' + tx + '%20' + u} target="_blank" rel="noopener noreferrer" aria-label={t.shareWa}><i className="ph ph-whatsapp-logo"></i></a>
          </div>
          <article className="gwp-art-body" style={{ '--q': B.q } as CSSProperties}>
            <p className="dek">{B.dek}</p>
            <p>{B.p[0]}</p>
            <blockquote><p>“{B.quote[0]}”</p><cite>{B.quote[1]}</cite></blockquote>
            {B.p.slice(1).map((x) => <p key={x}>{x}</p>)}
          </article>
          <aside className="gwp-art-aside">
            <h5>{t.writingH}</h5>
            <p>{t.writingP}</p>
            <a href="mailto:support@swipas.com">support@swipas.com</a>
          </aside>
        </div>
      </div>
      <section className="gwp-sec" style={{ borderTop: '1px solid var(--hairline-light)' }}><div className="gwp-wrap">
        <div className="gwp-news-head"><h2 className="gwp-h2" style={{ margin: 0 }}>{T.common.moreNews}</h2></div>
        <div className="gwp-news">{rest.map((n) => <GwpStoryCard key={n[5]} n={n} />)}</div>
      </div></section>
    </>
  );
}
