// Press story bodies are HTML from the admin's rich text editor. Older stories are plain
// text with a blank line between paragraphs; toHtml() turns those into <p> paragraphs.
// Never put a body on the page without cleanHtml() (lib/press-clean.ts) first.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const isHtml = (body: string) => /^\s*</.test(body);

export function toHtml(body: string) {
  if (isHtml(body)) return body;
  return body.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
}

/** Text only, for word counts and "is it empty?". */
export const plainText = (body: string) =>
  (isHtml(body) ? body.replace(/<(br|hr|\/p|\/h[1-6]|\/li|\/blockquote)[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, 'x') : body).replace(/\s+/g, ' ').trim();

const VOID = new Set(['br', 'hr', 'img', 'wbr']);
/** Splits well-formed HTML after its first top-level block (the quote goes there). */
export function splitFirst(html: string): [string, string] {
  let depth = 0;
  const re = /<(\/?)([a-z0-9]+)[^>]*?(\/?)>/gi;
  for (let m; (m = re.exec(html)); ) {
    const tag = m[2].toLowerCase();
    if (VOID.has(tag) || m[3]) { if (depth === 0) return [html.slice(0, re.lastIndex), html.slice(re.lastIndex)]; continue; }
    depth += m[1] ? -1 : 1;
    if (depth === 0) return [html.slice(0, re.lastIndex), html.slice(re.lastIndex)];
  }
  return [html, ''];
}
