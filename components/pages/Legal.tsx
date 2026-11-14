'use client';
// Terms of use and Privacy policy (/terms and /privacy), with a contents list that
// highlights the section you're reading.
import Link from 'next/link';
import { useEffect, useState, type MouseEvent } from 'react';
import { GwpHead } from './parts';
import { type LegalDoc } from '@/lib/pages-data';
import { useT } from '@/lib/i18n';

/** Section anchor, e.g. #s3 (by number, so it works in every language). */
const gwpId = (i: number) => 's' + (i + 1);

function GwpPara({ t }: { t: string }) {
  if (t[0] === '•') return <ul>{t.slice(1).split('|').map((x) => <li key={x}>{x}</li>)}</ul>;
  return <p>{t}</p>;
}

function GwpLegal({ doc }: { doc: LegalDoc }) {
  const t = useT().legal;
  const [on, setOn] = useState(0);
  useEffect(() => {
    const els = doc.sections.map((s, i) => document.getElementById(gwpId(i))).filter((e): e is HTMLElement => !!e);
    const onS = () => { let a = 0; els.forEach((el, i) => { if (el.getBoundingClientRect().top < 140) a = i; }); setOn(a); };
    addEventListener('scroll', onS, { passive: true }); onS();
    return () => removeEventListener('scroll', onS);
  }, [doc]);
  const jump = (e: MouseEvent, i: number) => {
    e.preventDefault();
    const el = document.getElementById(gwpId(i));
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 88, behavior: 'smooth' });
  };
  return (
    <div className="gwp-wrap gwp-legal">
      <nav className="gwp-toc" aria-label={t.contents}>
        {doc.sections.map((s, i) => <a key={s[0]} href={'#' + gwpId(i)} className={on === i ? 'on' : ''} onClick={(e) => jump(e, i)}>{s[0]}</a>)}
      </nav>
      <article className="gwp-doc">
        <div className="gwp-sum">
          <h3>{t.short}</h3>
          <ul>{doc.summary.map(([ic, t]) => <li key={t}><i className={'ph ph-' + ic}></i><span>{t}</span></li>)}</ul>
        </div>
        {doc.sections.map((s, i) => (
          <section key={s[0]} id={gwpId(i)}>
            <h2><span>{String(i + 1).padStart(2, '0')}</span>{s[0]}</h2>
            {s[1].map((t, j) => <GwpPara key={j} t={t} />)}
          </section>
        ))}
      </article>
    </div>
  );
}

export function GwpLegalPage({ tab }: { tab: 'terms' | 'privacy' }) {
  const T = useT(), t = T.legal;
  const doc = tab === 'terms' ? T.content.terms : T.content.privacy;
  return (
    <>
      <GwpHead
        look="legal"
        title={tab === 'terms' ? t.termsTitle : t.privacyTitle}
        lede={tab === 'terms' ? t.termsLede : t.privacyLede}
        meta={<span>{T.common.lastUpdated(doc.updated)}</span>}
      >
        <div className="gwp-seg" role="tablist">
          {([['terms', t.tabTerms], ['privacy', t.tabPrivacy]] as const).map(([k, l]) => (
            <Link key={k} href={'/' + k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} scroll={false}>{l}</Link>
          ))}
        </div>
      </GwpHead>
      <GwpLegal key={tab} doc={doc} />
    </>
  );
}
