// Allows only the formatting the editor can make, so a story can never carry scripts,
// styles or tracking into the public page.
import sanitizeHtml from 'sanitize-html';
import { toHtml } from './press-html';

export function cleanHtml(body: string) {
  return sanitizeHtml(toHtml(body), {
    allowedTags: ['p', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'hr', 'br', 'img', 'span'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'loading'], ol: ['start'], span: ['style'] },
    // Text size and colour from the editor: only these values, nothing else in style="".
    allowedStyles: {
      span: {
        color: [/^#[0-9a-f]{3,6}$/i, /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i],
        'font-size': [/^(0\.85|1\.25|1\.5)em$/],
      },
    },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https'] },
    // Pictures must come from a full https address (the admin uploads them to Supabase).
    exclusiveFilter: (frame) => frame.tag === 'img' && !/^https:\/\//i.test(frame.attribs.src || ''),
    transformTags: {
      a: (tag, attribs) => {
        const ext = /^https?:/i.test(attribs.href || '') && !/^https?:\/\/(www\.)?swipas\.com/i.test(attribs.href || '');
        return { tagName: 'a', attribs: ext ? { ...attribs, target: '_blank', rel: 'noopener noreferrer' } : attribs };
      },
      img: (tag, attribs) => ({ tagName: 'img', attribs: { ...attribs, loading: 'lazy' } }),
    },
  });
}
