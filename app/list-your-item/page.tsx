import type { Metadata } from 'next';
import { ListYourItem } from '@/components/pages/ListYourItem';

export const metadata: Metadata = {
  title: 'Got something you’d sell?',
  description: 'Tell Swipas what you’d sell and we’ll email you the moment we launch, so you can list it first.',
  alternates: { canonical: '/list-your-item' },
};

export default function Page() {
  return <ListYourItem />;
}
