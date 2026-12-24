import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';

export function AkordThresholdsHint() {
  const t = useTranslations('dashboard');

  return (
    <p className="text-xs text-muted-foreground sm:text-sm">
      {t.rich('akordThresholdsMissing', {
        link: (chunks) => (
          <Link href="/profile" className="font-medium text-primary underline underline-offset-2">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
