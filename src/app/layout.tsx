import type { Metadata } from 'next';
import { Instrument_Serif, Outfit, Schibsted_Grotesk } from 'next/font/google';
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
      <body className="min-h-svh font-sans">{children}</body>
    </html>
  );
}
