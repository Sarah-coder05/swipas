'use client';
// Cobalt design-system components used by the Swipas site (ported from the bundled DS).
import { useT } from '@/lib/i18n';
import { useId, useState, type ButtonHTMLAttributes, type ChangeEvent, type CSSProperties, type ReactNode } from 'react';

/* ── Button ─────────────────────────────────────────── */
type Variant = 'primary' | 'dark' | 'brand' | 'soft' | 'outline-light' | 'outline-dark';
const V: Record<Variant, { bg: string; fg: string; hover: string; press: string; border: string }> = {
  primary: { bg: 'var(--white)', fg: 'var(--black)', hover: 'var(--gray-50)', press: 'var(--faint)', border: 'none' },
  dark: { bg: 'var(--black)', fg: 'var(--on-dark)', hover: 'var(--gray-900)', press: 'var(--charcoal)', border: 'none' },
  brand: { bg: 'var(--cobalt-500)', fg: 'var(--on-cobalt)', hover: 'var(--cobalt-400)', press: 'var(--cobalt-600)', border: 'none' },
  soft: { bg: 'var(--gray-50)', fg: 'var(--ink)', hover: 'var(--hairline-light)', press: 'var(--faint)', border: 'none' },
  'outline-light': { bg: 'var(--white)', fg: 'var(--ink)', hover: 'var(--gray-50)', press: 'var(--hairline-light)', border: '1px solid var(--hairline-strong)' },
  'outline-dark': { bg: 'var(--black)', fg: 'var(--on-dark)', hover: 'var(--gray-900)', press: 'var(--charcoal)', border: '1px solid var(--on-dark)' },
};

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  iconRight?: ReactNode;
  style?: CSSProperties;
}

export function Button({ variant = 'primary', size = 'md', icon, iconRight, disabled, onClick, children, style, ...rest }: ButtonProps) {
  const [h, setH] = useState(false), [p, setP] = useState(false);
  const v = V[variant] || V.primary;
  const sz: CSSProperties =
    size === 'sm'
      ? { height: 36, padding: '8px 16px', fontSize: 14, lineHeight: 1.43, letterSpacing: 0 }
      : size === 'lg'
        ? { height: 56, padding: '14px 32px', fontSize: 20, lineHeight: 1.4, fontFamily: 'var(--font-display)', fontWeight: 500 }
        : { height: 48, padding: '14px 28px', fontSize: 16, lineHeight: 1.5, letterSpacing: '0.24px' };
  if (v.border !== 'none' && size !== 'sm' && size !== 'lg') sz.padding = '13px 27px';
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => { setH(false); setP(false); }}
      onMouseDown={() => setP(true)}
      onMouseUp={() => setP(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxSizing: 'border-box', whiteSpace: 'nowrap',
        borderRadius: 'var(--radius-full)', fontFamily: 'var(--font-body)', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        border: v.border, background: p ? v.press : h ? v.hover : v.bg, color: v.fg, opacity: disabled ? 0.4 : 1,
        transform: p ? 'scale(0.98)' : 'none', transition: 'background 150ms var(--ease-out), transform 150ms var(--ease-out)',
        ...sz, ...style,
      }}
    >
      {icon}{children}{iconRight}
    </button>
  );
}

/* ── SubNavPill ─────────────────────────────────────── */
export function SubNavPill({ active, tone = 'dark', onClick, children, style }: { active?: boolean; tone?: 'dark' | 'light'; onClick?: () => void; children: ReactNode; style?: CSSProperties }) {
  const d = tone === 'dark';
  const bg = active ? (d ? 'var(--white)' : 'var(--black)') : d ? 'var(--gray-900)' : 'var(--gray-50)';
  const fg = active ? (d ? 'var(--black)' : 'var(--white)') : d ? 'var(--on-dark)' : 'var(--ink)';
  return (
    <button type="button" onClick={onClick} aria-pressed={!!active} style={{
      height: 36, padding: '8px 16px', boxSizing: 'border-box', border: 'none', borderRadius: 'var(--radius-full)', background: bg, color: fg,
      fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, lineHeight: 1.43, cursor: 'pointer', whiteSpace: 'nowrap',
      transition: 'background 150ms var(--ease-out)', ...style,
    }}>{children}</button>
  );
}

/* ── DownloadTile ───────────────────────────────────── */
export function DownloadTile({ store = 'apple', href = '#', style }: { store?: 'apple' | 'google'; href?: string; style?: CSSProperties }) {
  const a = store === 'apple', t = useT().dl;
  return (
    <a href={href} style={{ display: 'inline-flex', alignItems: 'center', gap: 12, height: 56, padding: '12px 20px', boxSizing: 'border-box', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)', color: 'var(--ink)', textDecoration: 'none', fontFamily: 'var(--font-body)', ...style }}>
      <i className={'ph-fill ' + (a ? 'ph-apple-logo' : 'ph-google-play-logo')} style={{ fontSize: 24 }}></i>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
        <span style={{ fontSize: 11, color: 'var(--mute)' }}>{a ? t.appleK : t.googleK}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{a ? t.apple : t.google}</span>
      </span>
    </a>
  );
}

/* ── TextInput ──────────────────────────────────────── */
export interface TextInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  helper?: string;
  error?: string | null;
  type?: string;
  disabled?: boolean;
  style?: CSSProperties;
}

export function TextInput({ label, placeholder, value, onChange, helper, error, type = 'text', disabled, style }: TextInputProps) {
  const [f, setF] = useState(false);
  const id = useId();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'var(--font-body)', ...style }}>
      {label && <label htmlFor={id} style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{label}</label>}
      <input
        id={id} type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled}
        aria-invalid={!!error || undefined}
        onFocus={() => setF(true)} onBlur={() => setF(false)}
        style={{
          height: 56, padding: '14px 16px', boxSizing: 'border-box', borderRadius: 'var(--radius-md)',
          border: '1px solid ' + (error ? 'var(--danger)' : f ? 'var(--cobalt-500)' : 'var(--hairline-light)'),
          boxShadow: f ? 'var(--focus-ring)' : 'none', outline: 'none', background: disabled ? 'var(--gray-50)' : 'var(--white)',
          color: 'var(--ink)', fontFamily: 'inherit', fontSize: 16, letterSpacing: '0.24px', transition: 'border-color 150ms, box-shadow 150ms',
        }}
      />
      {(error || helper) && <div style={{ fontSize: 13, color: error ? 'var(--danger-text)' : 'var(--mute)' }}>{error || helper}</div>}
    </div>
  );
}

/* ── NavBar ─────────────────────────────────────────── */
export interface NavBarProps {
  brand?: ReactNode;
  links?: string[];
  active?: string;
  onNav?: (link: string) => void;
  /** Where each link goes without JavaScript (and for search engines); onNav still handles the click. */
  href?: (link: string) => string;
  onCta?: () => void;
  cta?: string;
  /** Rendered where the globe icon sits (e.g. a language picker). Defaults to the globe icon. */
  globe?: ReactNode;
  style?: CSSProperties;
}

export function NavBar({ brand = 'Cobalt', links = ['Personal', 'Business', 'Company'], active, onNav, href, onCta, cta = 'Get started', globe, style }: NavBarProps) {
  return (
    <nav style={{ height: 64, background: 'var(--black)', color: 'var(--on-dark)', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 32, fontFamily: 'var(--font-body)', position: 'sticky', top: 0, zIndex: 10, ...style }}>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 24, letterSpacing: '-0.48px', cursor: 'pointer' }} onClick={() => onNav?.('home')}>{brand}</span>
      <div style={{ display: 'flex', gap: 28, flex: 1 }}>
        {links.map((l) => (
          <a key={l} href={href?.(l) ?? '/'} onClick={(e) => { if (onNav) { e.preventDefault(); onNav(l); } }} style={{ color: active === l ? 'var(--on-dark)' : 'var(--on-dark-mute)', fontWeight: 600, fontSize: 16, letterSpacing: '0.24px', cursor: 'pointer', textDecoration: 'none' }}>{l}</a>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {globe ?? <i className="ph ph-globe" style={{ fontSize: 20, color: 'var(--on-dark-mute)' }}></i>}
        <Button variant="primary" size="sm" onClick={onCta}>{cta}</Button>
      </div>
    </nav>
  );
}
