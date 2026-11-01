import { useTranslations } from 'next-intl';

const PROBLEMS = [
  { titleKey: 'problemManualTitle', descriptionKey: 'problemManualDescription' },
  { titleKey: 'problemCalculationTitle', descriptionKey: 'problemCalculationDescription' },
  { titleKey: 'problemExcelTitle', descriptionKey: 'problemExcelDescription' },
];

export function ProblemSection() {
  const t = useTranslations('landing');

  return (
    <section className="py-10 sm:py-14">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('problemTitle')}</h2>

      <dl className="mt-6 grid border-t sm:grid-cols-3 sm:gap-8">
        {PROBLEMS.map(({ titleKey, descriptionKey }) => (
          <div key={titleKey} className="border-b py-4 sm:border-b-0 sm:pt-5">
            <dt className="font-semibold">{t(titleKey)}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">{t(descriptionKey)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
