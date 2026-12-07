import type { Metadata } from 'next';
import { Instrument_Serif, Outfit, Schibsted_Grotesk } from 'next/font/google';
import Image from 'next/image';
import { DesktopViewport } from '@/components/desktop-viewport';
import './globals.css';

const schibsted = Schibsted_Grotesk({
  variable: '--font-schibsted-grotesk',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
});

export const metadata: Metadata = {
  title: {
    default: 'monis — Find Your Signature Chair',
    template: '%s · monis',
  },
  description:
    'Curate a space that feels unmistakably yours. From daily desk essentials to weekend gear, enjoy the best of everything with none of the permanence.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${schibsted.variable} ${outfit.variable} ${instrumentSerif.variable} antialiased`}
    >
      <body className="min-h-svh font-sans">
        <DesktopViewport>{children}</DesktopViewport>
        <main className="unsupported-viewport place-items-center bg-white p-6 text-center text-home-ink">
          <div className="flex max-w-xs flex-col items-center gap-3">
            <Image src="/brand/monis.svg" width={100} height={36} alt="monis" />
            <h1 className="font-display text-2xl font-medium">This screen is too narrow</h1>
            <p className="text-sm text-home-body">Use a window at least 1024px wide.</p>
          </div>
        </main>
      </body>
    </html>
  );
}
