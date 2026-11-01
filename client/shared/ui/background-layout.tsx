import { cn } from '@/shared/lib/cn';

interface Props {
  forLanguageSwitch?: boolean;
}

export function BackgroundLayout({ forLanguageSwitch = false }: Props) {
  return (
    <div
      className={cn(
        'fixed inset-0 overflow-hidden bg-background transition-colors duration-300',
        forLanguageSwitch ? 'z-0' : 'pointer-events-none -z-10',
      )}
    >
      {/* Only needed for language switch overlay to cover page content */}
      {forLanguageSwitch && <div className="absolute inset-0 bg-background" />}
    </div>
  );
}
