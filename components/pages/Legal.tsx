'use client';
// Terms of use, Privacy policy and Policies (/terms, /privacy, /policies), with a contents list
// that highlights the section you're reading.
import Link from 'next/link';
import { Fragment, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { GwpHead } from './parts';
import { type LegalDoc } from '@/lib/pages-data';
import { useT } from '@/lib/i18n';

/** Section anchor, e.g. #s3 (by number, so it works in every language). */
const gwpId = (i: number) => 's' + (i + 1);

/** {{label|page}} in the text becomes a link to that info page, e.g. {{Policies|policies}}. */
function gwpInline(t: string): ReactNode[] {
  const out: ReactNode[] = [], re = /\{\{([^|}]+)\|([a-z]+)\}\}/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(t))) { out.push(t.slice(last, m.index), <Link key={m.index} href={'/' + m[2]}>{m[1]}</Link>); last = re.lastIndex; }
  out.push(t.slice(last));
  return out;
}

function GwpPara({ t }: { t: string }) {
  if (t[0] === '•') return <ul>{t.slice(1).split('|').map((x) => <li key={x}>{gwpInline(x)}</li>)}</ul>;
  return <p>{gwpInline(t)}</p>;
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
        {doc.sections.map((s, i) => (
          <Fragment key={s[0]}>
            {s[2] && <span className="gwp-toc-g">{s[2]}</span>}
            <a href={'#' + gwpId(i)} className={on === i ? 'on' : ''} onClick={(e) => jump(e, i)}>{s[0]}</a>
          </Fragment>
        ))}
      </nav>
      <article className="gwp-doc">
        <div className="gwp-sum">
          <h2>{t.short}</h2>
          <ul>{doc.summary.map(([ic, t]) => <li key={t}><i className={'ph ph-' + ic}></i><span>{t}</span></li>)}</ul>
        </div>
        {doc.sections.map((s, i) => (
          <section key={s[0]} id={gwpId(i)}>
            {s[2] && <div className="gwp-grp">{t.group(s[2])}</div>}
            <h2><span>{String(i + 1).padStart(2, '0')}</span>{s[0]}</h2>
            {s[1].map((t, j) => <GwpPara key={j} t={t} />)}
          </section>
        ))}
      </article>
    </div>
  );
}

type Tab = 'terms' | 'privacy' | 'policies';

export function GwpLegalPage({ tab }: { tab: Tab }) {
  const T = useT(), t = T.legal;
  const doc = T.content[tab];
  const head: Record<Tab, [string, string]> = { terms: [t.termsTitle, t.termsLede], privacy: [t.privacyTitle, t.privacyLede], policies: [t.policiesTitle, t.policiesLede] };
  return (
    <>
      <GwpHead
        look="legal"
        title={head[tab][0]}
        lede={head[tab][1]}
        meta={<span>{T.common.lastUpdated(doc.updated)}</span>}
      >
        <div className="gwp-seg" role="tablist">
          {([['terms', t.tabTerms], ['privacy', t.tabPrivacy], ['policies', t.tabPolicies]] as const).map(([k, l]) => (
            <Link key={k} href={'/' + k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} scroll={false}>{l}</Link>
          ))}
        </div>
      </GwpHead>
      <GwpLegal key={tab} doc={doc} />
    </>
  );
}
