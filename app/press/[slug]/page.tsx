import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GwpShell } from '@/components/pages/parts';
import { GwpStory } from '@/components/pages/Story';
import { getPress, listPress } from '@/lib/press-server';
import { cleanHtml } from '@/lib/press-clean';

// Stories published after the last deploy are rendered on first visit, then cached.
export async function generateStaticParams() {
  return (await listPress()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPress(slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.dek || undefined,
    alternates: { canonical: '/press/' + slug },
    openGraph: { type: 'article', title: p.title, description: p.dek || undefined, publishedTime: p.published_at ?? undefined, images: p.cover_url ? [p.cover_url] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, all] = await Promise.all([getPress(slug), listPress()]);
  if (!post) notFound();
  return <GwpShell><GwpStory post={{ ...post, body: cleanHtml(post.body) }} more={all.filter((p) => p.slug !== slug)} /></GwpShell>;
}
