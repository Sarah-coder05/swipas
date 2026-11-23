import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GwpShell } from '@/components/pages/parts';
import { SharedListing } from '@/components/pages/SharedListing';
import { getListingCard, listingPhoto } from '@/lib/listing-card';

const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const l = await getListingCard(id);
  if (!l) return { robots: { index: false } };
  const photo = listingPhoto(l.photo);
  const title = `${l.title} for ${naira(l.price)}`;
  const description = l.status === 'live' ? `On Swipas in ${l.area}. Join Swipas to make an offer before it's gone.` : `This listing on Swipas has ${l.status === 'sold' ? 'sold' : 'ended'}.`;
  return { title, description, robots: { index: false }, openGraph: { title, description, images: photo ? [photo] : undefined } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = await getListingCard(id);
  if (!l) notFound();
  return <GwpShell><SharedListing l={{ ...l, photo: listingPhoto(l.photo) }} /></GwpShell>;
}
