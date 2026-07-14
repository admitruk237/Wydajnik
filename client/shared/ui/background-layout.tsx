import { cn } from '@/shared/lib/cn';

interface Props {
  forLanguageSwitch?: boolean;
}

export function BackgroundLayout({ forLanguageSwitch = false }: Props) {
  return (
    <div
      className={cn(
        'fixed inset-0 overflow-hidden transition-colors duration-300',
        forLanguageSwitch ? 'z-0' : 'pointer-events-none -z-10',
      )}
    >
      {/* Only needed for language switch overlay to cover page content */}
      {forLanguageSwitch && <div className="absolute inset-0 bg-qf-bg" />}

      {/* Gradient layer */}
      <div className="absolute inset-0 bg-linear-to-br from-qf-bg via-qf-primary/10 to-qf-secondary/15 dark:from-qf-bg dark:via-qf-bg dark:to-qf-bg" />

      {/* Light theme overlay */}
      <div className="absolute inset-0 bg-linear-to-br from-qf-primary/10 via-transparent to-qf-secondary/15 dark:hidden" />

      {/* Dot pattern */}
      <div className="absolute inset-0 bg-dot-pattern opacity-70" />

      {/* Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-1/2 h-1/2 bg-qf-primary rounded-full blur-[120px] opacity-25 animate-blob" />
      <div className="absolute top-[-10%] right-[-10%] w-1/2 h-1/2 bg-qf-secondary rounded-full blur-[120px] opacity-25 animate-blob animation-delay-2000" />
      <div className="absolute bottom-[-20%] left-1/5 w-3/5 h-3/5 bg-qf-primary rounded-full blur-[140px] opacity-15 animate-blob animation-delay-4000" />
    </div>
  );
}
