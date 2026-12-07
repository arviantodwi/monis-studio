import type { Metadata } from 'next';
import StudioConfigurator from '@/components/studio/studio-configurator';

export const metadata: Metadata = {
  title: 'Studio',
  description:
    'Build your own workspace with the monis Studio configurator. Pick a desk, chair, monitor and lighting, then switch between day and night.',
};

export default function StudioPage() {
  return <StudioConfigurator />;
}
