'use client';
// Rich text box for press stories: headings, text size and colour, bold/italic/underline,
// lists, quotes, links, dividers and images. Saves HTML; the public page cleans it again before showing it.
import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { LogoSpin } from '../LogoSpin';

/** Sizes are relative (em) so they scale with the page's text on phones and computers. */
export const SIZES = [
  { v: '', label: 'Normal size' },
  { v: '0.85em', label: 'Small' },
  { v: '1.25em', label: 'Large' },
  { v: '1.5em', label: 'Extra large' },
];
/** Swipas brand colours first, then a few extras. */
export const COLOURS = [
  { v: '#191c1f', label: 'Ink' }, { v: '#505a63', label: 'Grey' },
  { v: '#00a87e', label: 'Teal' }, { v: '#e61e49', label: 'Pink' }, { v: '#ec7e00', label: 'Orange' }, { v: '#007bc2', label: 'Blue' },
  { v: '#7a3fd1', label: 'Purple' }, { v: '#1f7a3a', label: 'Green' }, { v: '#b3261e', label: 'Red' },
];

type Props = {
  id: string;
  value: string;
  onChange: (html: string) => void;
  /** Uploads a picture and returns its web address, or null if it failed. */
  uploadImage: (f: File) => Promise<string | null>;
  placeholder?: string;
  /** Show the text without letting anyone change it. */
  readOnly?: boolean;
};

export function RichText({ id, value, onChange, uploadImage, placeholder, readOnly }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['mailto', 'tel'] },
      }),
      Image.configure({ inline: false }),
      TextStyle, Color, FontSize,
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    content: value,
    editorProps: { attributes: { id, class: 'rte-body', 'aria-multiline': 'true', role: 'textbox' } },
    // An empty editor still holds "<p></p>"; save that as empty.
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  return (
    <div className="rte">
      {editor && !readOnly && <Toolbar editor={editor} uploadImage={uploadImage} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, uploadImage }: { editor: Editor; uploadImage: Props['uploadImage'] }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p',
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link'),
      size: (e.getAttributes('textStyle').fontSize as string | undefined) ?? '',
      color: (e.getAttributes('textStyle').color as string | undefined) ?? '',
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [palette, setPalette] = useState(false);
  const palRef = useRef<HTMLDivElement>(null);
  // Close the colour palette when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!palette) return;
    const off = (e: MouseEvent) => { if (!palRef.current?.contains(e.target as Node)) setPalette(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPalette(false); };
    addEventListener('mousedown', off); addEventListener('keydown', esc);
    return () => { removeEventListener('mousedown', off); removeEventListener('keydown', esc); };
  }, [palette]);
  const setColour = (v: string) => { if (v) c().setColor(v).run(); else c().unsetColor().removeEmptyTextStyle().run(); setPalette(false); };
  const setSize = (v: string) => { if (v) c().setFontSize(v).run(); else c().unsetFontSize().removeEmptyTextStyle().run(); };
  const c = () => editor.chain().focus();

  function setBlock(v: string) {
    if (v === 'h2') c().setHeading({ level: 2 }).run();
    else if (v === 'h3') c().setHeading({ level: 3 }).run();
    else c().setParagraph().run();
  }
  function link() {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = prompt('Link address (leave empty to remove the link)', prev ?? 'https://');
    if (url === null) return;
    const u = url.trim();
    if (!u || u === 'https://') { c().extendMarkRange('link').unsetLink().run(); return; }
    const href = /^(https?:|mailto:|tel:|\/)/i.test(u) ? u : /@/.test(u) ? 'mailto:' + u : 'https://' + u;
    if (editor.state.selection.empty && !prev) c().insertContent({ type: 'text', text: u, marks: [{ type: 'link', attrs: { href } }] }).run();
    else c().extendMarkRange('link').setLink({ href }).run();
  }
  async function image(f: File | undefined) {
    if (fileRef.current) fileRef.current.value = '';
    if (!f) return;
    setUploading(true);
    const src = await uploadImage(f);
    setUploading(false);
    if (src) c().setImage({ src, alt: '' }).run();
  }

  const B = ({ on, label, icon, run, disabled }: { on?: boolean; label: string; icon: string; run: () => void; disabled?: boolean }) => (
    <button type="button" className="rte-btn" aria-pressed={on} aria-label={label} title={label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={run}>
      {icon === 'loader' ? <LogoSpin size={18} /> : <i className={'ph' + (on ? '-bold' : '') + ' ph-' + icon}></i>}
    </button>
  );

  return (
    <div className="rte-bar" role="toolbar" aria-label="Formatting">
      <select className="rte-select" aria-label="Text style" value={s.block} onChange={(e) => setBlock(e.target.value)}>
        <option value="p">Normal text</option>
        <option value="h2">Heading</option>
        <option value="h3">Subheading</option>
      </select>
      <select className="rte-select" aria-label="Text size" value={SIZES.some((z) => z.v === s.size) ? s.size : ''} onChange={(e) => setSize(e.target.value)}>
        {SIZES.map((z) => <option key={z.v} value={z.v}>{z.label}</option>)}
      </select>
      <div className="rte-pal-wrap" ref={palRef}>
        <button type="button" className="rte-btn" aria-label="Text colour" title="Text colour" aria-expanded={palette} onMouseDown={(e) => e.preventDefault()} onClick={() => setPalette((x) => !x)}>
          <span className="rte-a" style={{ borderBottomColor: s.color || 'currentColor' }}>A</span>
        </button>
        {palette && (
          <div className="rte-pal" role="dialog" aria-label="Text colour">
            <div className="rte-swatches">
              {COLOURS.map((k) => (
                <button key={k.v} type="button" className="rte-sw" style={{ background: k.v }} title={k.label} aria-label={k.label} aria-pressed={s.color.toLowerCase() === k.v} onMouseDown={(e) => e.preventDefault()} onClick={() => setColour(k.v)} />
              ))}
            </div>
            <div className="rte-pal-row">
              <label className="rte-custom">
                <input type="color" value={/^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#191c1f'} onChange={(e) => c().setColor(e.target.value).run()} />
                Custom colour
              </label>
              <button type="button" className="btn-link" onMouseDown={(e) => e.preventDefault()} onClick={() => setColour('')}>Default</button>
            </div>
          </div>
        )}
      </div>
      <span className="rte-sep" />
      <B on={s.bold} label="Bold (Ctrl+B)" icon="text-b" run={() => c().toggleBold().run()} />
      <B on={s.italic} label="Italic (Ctrl+I)" icon="text-italic" run={() => c().toggleItalic().run()} />
      <B on={s.underline} label="Underline (Ctrl+U)" icon="text-underline" run={() => c().toggleUnderline().run()} />
      <B on={s.strike} label="Strikethrough" icon="text-strikethrough" run={() => c().toggleStrike().run()} />
      <span className="rte-sep" />
      <B on={s.bullet} label="Bulleted list" icon="list-bullets" run={() => c().toggleBulletList().run()} />
      <B on={s.ordered} label="Numbered list" icon="list-numbers" run={() => c().toggleOrderedList().run()} />
      <B on={s.quote} label="Quote" icon="quotes" run={() => c().toggleBlockquote().run()} />
      <span className="rte-sep" />
      <B on={s.link} label="Link" icon="link" run={link} />
      <B label={uploading ? 'Uploading image…' : 'Image'} icon={uploading ? 'loader' : 'image'} disabled={uploading} run={() => fileRef.current?.click()} />
      <B label="Divider line" icon="minus" run={() => c().setHorizontalRule().run()} />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="vh" tabIndex={-1} aria-hidden="true" onChange={(e) => image(e.target.files?.[0])} />
      <span className="rte-sep" />
      <B label="Clear formatting (also removes size and colour)" icon="text-t-slash" run={() => c().unsetAllMarks().clearNodes().run()} />
      <B label="Undo (Ctrl+Z)" icon="arrow-counter-clockwise" disabled={!s.undo} run={() => c().undo().run()} />
      <B label="Redo (Ctrl+Shift+Z)" icon="arrow-clockwise" disabled={!s.redo} run={() => c().redo().run()} />
    </div>
  );
}
