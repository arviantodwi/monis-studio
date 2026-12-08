import type { Metadata } from 'next';
import { StudioCart } from '@/components/studio/cart/studio-cart';

export const metadata: Metadata = {
  title: 'Setup cart',
  description: 'Review the items and rental cost of your monis Studio setup.',
};

export default function StudioCartPage() {
  return <StudioCart />;
}
