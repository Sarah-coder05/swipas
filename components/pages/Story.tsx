'use client';
// A single press story, e.g. /press/escrow
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { GwpHead } from './parts';
import { GwpCover, GwpStoryCard } from './Pages';
import { useT } from '@/lib/i18n';
import { pressDate, tagLook, type PressPost } from '@/lib/press';
import { plainText, splitFirst } from '@/lib/press-html';

/** `post.body` must already be cleaned with cleanHtml(). `more` is the other stories to suggest underneath. */
export function GwpStory({ post, more }: { post: PressPost; more: PressPost[] }) {
  const T = useT(), t = T.press;
  const { title, tag } = post;
  const k = tagLook(tag);
  const [first, after] = splitFirst(post.body);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => { setUrl(location.href); }, []);
  const copy = () => { void navigator.clipboard?.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const rest = more.slice(0, 3);
  // ~200 words a minute.
  const words = [post.dek, plainText(post.body), post.quote].join(' ').split(/\s+/).length;
  const mins = Math.max(1, Math.round(words / 200));
  const u = encodeURIComponent(url), tx = encodeURIComponent(title);
  return (
    <>
      <GwpHead look="press" noStack title={title} pre={<Link className="gwp-back" href="/press"><i className="ph-bold ph-arrow-left"></i>{T.common.allNews}</Link>}>
        <div className="gwp-art-meta">
          <span className="gwp-story-tag" style={{ background: k.color }}><i className={'ph-fill ph-' + k.icon}></i>{tag}</span>
          <time dateTime={post.published_at ?? undefined}>{pressDate(post.published_at)}</time><span>·</span><span>{T.common.minRead(mins)}</span>
        </div>
      </GwpHead>
      <div className="gwp-wrap">
        <div className="gwp-art-cover"><GwpCover p={post} /></div>
        <div className="gwp-art">
          <div className="gwp-share" aria-label={t.share}>
            <button onClick={copy} title={copied ? t.copied : t.copyLink} aria-label={t.copyLink}><i className={'ph ph-' + (copied ? 'check' : 'link')}></i></button>
            <a href={'https://twitter.com/intent/tweet?text=' + tx + '&url=' + u + '&via=Swipas_24hr'} target="_blank" rel="noopener noreferrer" aria-label={t.shareX}><i className="ph ph-x-logo"></i></a>
            <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + u} target="_blank" rel="noopener noreferrer" aria-label={t.shareLi}><i className="ph ph-linkedin-logo"></i></a>
            <a href={'https://wa.me/?text=' + tx + '%20' + u} target="_blank" rel="noopener noreferrer" aria-label={t.shareWa}><i className="ph ph-whatsapp-logo"></i></a>
          </div>
          <article className="gwp-art-body" style={{ '--q': k.tint } as CSSProperties}>
            {post.dek && <p className="dek">{post.dek}</p>}
            <div className="gwp-rich" dangerouslySetInnerHTML={{ __html: first }} />
            {post.quote && <blockquote><p>“{post.quote}”</p>{post.quote_by && <cite>{post.quote_by}</cite>}</blockquote>}
            {after && <div className="gwp-rich" dangerouslySetInnerHTML={{ __html: after }} />}
          </article>
          <aside className="gwp-art-aside">
            <h5>{t.writingH}</h5>
            <p>{t.writingP}</p>
            <a href="mailto:support@swipas.com">support@swipas.com</a>
          </aside>
        </div>
      </div>
      {rest.length > 0 && (
        <section className="gwp-sec" style={{ borderTop: '1px solid var(--hairline-light)' }}><div className="gwp-wrap">
          <div className="gwp-news-head"><h2 className="gwp-h2" style={{ margin: 0 }}>{T.common.moreNews}</h2></div>
          <div className="gwp-news">{rest.map((p) => <GwpStoryCard key={p.slug} p={p} />)}</div>
        </div></section>
      )}
    </>
  );
}
