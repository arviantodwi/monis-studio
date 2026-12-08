import { StudioSetupProvider } from '@/components/studio/shell/studio-setup-provider';

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <StudioSetupProvider>{children}</StudioSetupProvider>;
}
