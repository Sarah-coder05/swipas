'use client';
// The info pages: Press, Safety centre, Prohibited items and About. All text comes from
// the selected language (lib/i18n).
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { Button } from '../ds';
import { GwpCard, GwpHead, GwpPh } from './parts';
import { GWP_HIRING, GWP_SHOW_TEAM, GWP_TINTS } from '@/lib/pages-data';
import { useT, type Dict } from '@/lib/i18n';
import { pressDate, tagLook, type PressPost } from '@/lib/press';
import { HatLogo } from '../site/SantaHat';

const EMAIL = 'support@swipas.com';
const mail = (subject?: string) => () => { location.href = 'mailto:' + EMAIL + (subject ? '?subject=' + encodeURIComponent(subject) : ''); };

/** Cover image, or a soft tinted icon when the story has no image. */
export function GwpCover({ p }: { p: PressPost }) {
  const k = tagLook(p.tag);
  return p.cover_url ? <img className="gwp-cover-img" src={p.cover_url} alt="" /> : <GwpPh bg={k.tint} icon={k.icon} color={k.color} />;
}

/** One news card (used on Press and under each story). */
export function GwpStoryCard({ p, lead }: { p: PressPost; lead?: boolean }) {
  const T = useT();
  const k = tagLook(p.tag);
  return (
    <Link href={'/press/' + p.slug} className={'gwp-story' + (lead ? ' lead' : '')}>
      <div className="gwp-story-img">
        <GwpCover p={p} />
        <span className="gwp-story-tag" style={{ background: k.color }}><i className={'ph-fill ph-' + k.icon}></i>{p.tag}</span>
      </div>
      <div className="gwp-story-body">
        <time dateTime={p.published_at ?? undefined}>{pressDate(p.published_at)}</time>
        <h4>{p.title}</h4>
        <span className="gwp-story-go">{T.common.readStory}<i className="ph-bold ph-arrow-right"></i></span>
      </div>
    </Link>
  );
}

export function GwpPress({ news }: { news: PressPost[] }) {
  const T = useT(), t = T.press;
  const [more, setMore] = useState(false);
  return (
    <>
      <GwpHead look="press" title={t.title} lede={t.lede} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-cta">
          <div><h3>{t.mediaH}</h3><p>{t.mediaP}</p></div>
          <Button variant="dark" icon={<i className="ph ph-envelope-simple" style={{ fontSize: 20 }}></i>} onClick={mail('Press')}>{t.mediaBtn}</Button>
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-news-head"><h2 className="gwp-h2" style={{ margin: 0 }}>{T.common.latest}</h2></div>
        {news.length ? (
          <div className="gwp-news">
            {news.slice(0, more ? news.length : 4).map((p, i) => <GwpStoryCard key={p.slug} p={p} lead={i === 0} />)}
          </div>
        ) : <p className="gwp-sub">{t.none}</p>}
        {news.length > 4 && (
          <div className="gwp-news-more">
            <Button variant="outline-light" iconRight={<i className={'ph-bold ph-caret-' + (more ? 'up' : 'down')} style={{ fontSize: 14 }}></i>} onClick={() => setMore((m) => !m)}>{more ? T.common.showLess : T.common.showMore}</Button>
          </div>
        )}
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.brandH}</h2>
        <p className="gwp-sub">{t.brandP}</p>
        <div className="gwp-grid two">
          {[['', '/assets/swipas-logo.svg', t.logoDark, t.logoDarkD, 'swipas-logo.svg'], ['k', '/assets/swipas-logo-white.svg', t.logoLight, t.logoLightD, 'swipas-logo-white.svg']].map(([c, src, n, d, file]) => (
            <div key={file} className="gwp-asset">
              <div className={'gwp-logo ' + c}><HatLogo h={48} white={c === 'k'} alt={'Swipas ' + n} /></div>
              <div className="gwp-asset-f">
                <span>{n}<small>{d}</small></span>
                <a href={src} download={file} style={{ textDecoration: 'none' }} tabIndex={-1}>
                  <Button variant="soft" size="sm" icon={<i className="ph ph-download-simple" style={{ fontSize: 16 }}></i>}>{t.download}</Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div></section>
    </>
  );
}

const SAFETY_ICONS = ['lock-simple', 'eye-slash', 'identification-badge', 'star'];
const CHECK_ICONS = ['calendar-check', 'map-pin-area', 'credit-card'];

export function GwpSafety() {
  const t = useT().safety;
  return (
    <>
      <GwpHead look="safety" title={t.title} lede={t.lede} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.builtH}</h2>
        <p className="gwp-sub">{t.builtP}</p>
        <div className="gwp-grid">
          {t.built.map(([h, b], i) => <GwpCard key={SAFETY_ICONS[i]} tint={GWP_TINTS[i]} icon={SAFETY_ICONS[i]} title={h} body={b} />)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.checkH}</h2>
        <p className="gwp-sub">{t.checkP}</p>
        <div className="gwp-grid">
          {t.check.map(([h, items], i) => <GwpCard key={CHECK_ICONS[i]} tint={GWP_TINTS[i]} icon={CHECK_ICONS[i]} title={h} items={items} />)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.scamH}</h2>
        <p className="gwp-sub">{t.scamP}</p>
        <div className="gwp-rows">
          {t.scams.map(([h, p], i) => <div key={i} className="gwp-row"><h4>{h}</h4><p>{p}</p></div>)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="gwp-sos">
          <span className="gwp-sos-i"><i className="ph ph-phone"></i></span>
          <p><strong>{t.sosH}</strong> {t.sosP}</p>
          <a className="gwp-sos-n" href="tel:112">{t.sosCall}</a>
        </div>
        <div className="gwp-cta">
          <div><h3>{t.reportH}</h3><p>{t.reportP}</p></div>
          <Button variant="dark" onClick={mail('Safety')}>{t.reportBtn}</Button>
        </div>
      </div></section>
    </>
  );
}

/** swipas.com/delete-account: how to delete an account (Google Play requires this page). */
export function GwpDeleteAccount() {
  const T = useT(), t = T.del;
  return (
    <>
      <GwpHead look="legal" noStack title={t.title} lede={t.lede} meta={<span>{T.common.lastUpdated(t.updated)}</span>} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.appH}</h2>
        <p className="gwp-sub">{t.appP}</p>
        <div className="gwp-steps">
          {t.steps.map(([h, p], i) => <div key={i} className="gwp-step"><h3>{h}</h3><p>{p}</p></div>)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-grid two">
          <GwpCard icon="trash" title={t.goneH} items={t.gone} />
          <GwpCard icon="archive" title={t.keptH} items={t.kept} />
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.waitH}</h2>
        <p className="gwp-sub">{t.waitP}</p>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-cta">
          <div><h3>{t.mailH}</h3><p>{t.mailP}</p></div>
          <Button variant="dark" onClick={mail('Delete my account')}>{t.mailBtn}</Button>
        </div>
      </div></section>
    </>
  );
}

export function GwpProhibited() {
  const T = useT(), t = T.prohibited;
  return (
    <>
      <GwpHead look="prohibited" title={t.title} lede={t.lede} meta={<span>{T.common.lastUpdated(t.updated)}</span>} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.noH}</h2>
        <p className="gwp-sub">{t.noP}</p>
        <div className="gwp-grid">{T.content.banned.map(([i, h, b]) => <GwpCard key={i} no icon={i} title={h} body={b} />)}</div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.condH}</h2>
        <p className="gwp-sub">{t.condP}</p>
        <div className="gwp-rows">{T.content.restricted.map(([h, p], i) => <div key={i} className="gwp-row"><h4>{h}</h4><p>{p}</p></div>)}</div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.ifH}</h2>
        <p className="gwp-sub">{t.ifP}</p>
        <div className="gwp-steps">
          {t.steps.map(([h, p], i) => <div key={i} className="gwp-step"><h3>{h}</h3><p>{p}</p></div>)}
        </div>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <div className="gwp-cta">
          <div><h3>{t.seenH}</h3><p>{t.seenP}</p></div>
          <Button variant="dark" onClick={mail('Report a listing')}>{t.seenBtn}</Button>
        </div>
      </div></section>
    </>
  );
}

const initials = (n: string) => n.split(' ').map((w) => w[0]).join('');
const PASTEL: Record<string, string> = { 'var(--teal)': '#e2f3ee', 'var(--pink)': '#f6e7f1', 'var(--orange)': '#fbeee6', 'var(--light-blue)': '#e4e9f8' };

function GwpMember({ m, i, flip, onFlip }: { m: Dict['content']['team'][number]; i: number; flip: boolean; onFlip: () => void }) {
  const t = useT().about;
  const [name, role, c, find, fact] = m;
  return (
    <button className={'gwp-mem' + (flip ? ' flip' : '')} style={{ '--r': (i % 2 ? 2 : -2) + 'deg' } as CSSProperties} onClick={onFlip} aria-pressed={flip} aria-label={name + ', ' + role + '. ' + t.tapFlip}>
      <span className="gwp-mem-in">
        <span className="gwp-mem-f">
          <span className="gwp-mem-ph"><GwpPh bg={PASTEL[c] || '#f1f2f6'} text={initials(name)} color={c} /></span>
          <span className="gwp-mem-tx"><b>{name}</b><small>{role}</small></span>
          <span className="gwp-mem-hint"><i className="ph-bold ph-arrows-clockwise"></i></span>
        </span>
        <span className="gwp-mem-b">
          <span className="gwp-mem-k">{t.bestFind}</span>
          <span className="gwp-mem-find">{find}</span>
          <span className="gwp-mem-fact">{fact}</span>
          <span className="gwp-mem-who">{name}<i className="ph-bold ph-arrows-clockwise"></i></span>
        </span>
      </span>
    </button>
  );
}

export function GwpAbout() {
  const T = useT(), t = T.about, C = T.content;
  const [open, setOpen] = useState(-1);
  return (
    <>
      <GwpHead look="about" title={t.title} lede={t.lede} />
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.whatH}</h2>
        <p className="gwp-sub">{t.whatP}</p>
        <p className="gwp-quote">{C.boiler}</p>
      </div></section>
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.valuesH}</h2>
        <p className="gwp-sub">{t.valuesP}</p>
        <div className="gwp-cv">
          {C.values.map(([ic, c, h, b], i) => (
            <div key={ic + i} className="gwp-cv-i" style={{ '--c': c } as CSSProperties}>
              <div className="gwp-cv-top"><span className="gwp-cv-ic"><i className={'ph-fill ph-' + ic}></i></span><span className="gwp-cv-n">{String(i + 1).padStart(2, '0')}</span></div>
              <h3>{h}</h3>
              <p>{b}</p>
            </div>
          ))}
        </div>
      </div></section>
      {GWP_SHOW_TEAM && <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.teamH}</h2>
        <p className="gwp-sub">{t.teamP}</p>
        <div className="gwp-team">{C.team.map((m, i) => <GwpMember key={m[0]} m={m} i={i} flip={open === i} onFlip={() => setOpen((o) => (o === i ? -1 : i))} />)}</div>
      </div></section>}
      <section className="gwp-sec"><div className="gwp-wrap">
        <h2 className="gwp-h2">{t.joinH}</h2>
        <p className="gwp-sub">{GWP_HIRING ? t.joinP : t.joinNone}</p>
        {GWP_HIRING && <div className="gwp-roles">
          {C.roles.map(([title, team, loc]) => (
            <a key={title} href={'mailto:' + EMAIL + '?subject=' + encodeURIComponent(title)}>
              <span className="gwp-role-t">{title}</span><span className="gwp-role-m">{team}</span><span className="gwp-role-m">{loc}</span><i className="ph-bold ph-arrow-up-right"></i>
            </a>
          ))}
        </div>}
        <div style={{ marginTop: 32 }}><Button variant="dark" onClick={mail('Careers')}>{t.cvBtn}</Button></div>
      </div></section>
    </>
  );
}
