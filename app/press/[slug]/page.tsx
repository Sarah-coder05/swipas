import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GwpShell } from '@/components/pages/parts';
import { GwpStory } from '@/components/pages/Story';
import { GWP_BODIES, GWP_NEWS } from '@/lib/pages-data';

const find = (slug: string) => GWP_NEWS.find((n) => n[5] === 'news-' + slug);

export const dynamicParams = false;
export function generateStaticParams() {
  return GWP_NEWS.map((n) => ({ slug: n[5].replace(/^news-/, '') }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const n = find((await params).slug);
  return n ? { title: n[1], description: GWP_BODIES[n[5]]?.dek, alternates: { canonical: '/press/' + (await params).slug }, openGraph: { type: 'article', title: n[1], description: GWP_BODIES[n[5]]?.dek } } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const n = find((await params).slug);
  if (!n) notFound();
  return <GwpShell><GwpStory id={n[5]} /></GwpShell>;
}
