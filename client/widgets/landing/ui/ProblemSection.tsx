import { useTranslations } from 'next-intl';
import { FileWarning, Calculator, FileSpreadsheet, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/shared/ui/card';

interface ProblemCard {
  icon: LucideIcon;
  titleKey: string;
  descriptionKey: string;
}

const PROBLEM_CARDS: ProblemCard[] = [
  {
    icon: FileWarning,
    titleKey: 'problemManualTitle',
    descriptionKey: 'problemManualDescription',
  },
  {
    icon: Calculator,
    titleKey: 'problemCalculationTitle',
    descriptionKey: 'problemCalculationDescription',
  },
  {
    icon: FileSpreadsheet,
    titleKey: 'problemExcelTitle',
    descriptionKey: 'problemExcelDescription',
  },
];

export function ProblemSection() {
  const t = useTranslations('landing');

  return (
    <section className="py-12 sm:py-16">
      <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
        {t('problemTitle')}
      </h2>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {PROBLEM_CARDS.map(({ icon: Icon, titleKey, descriptionKey }) => (
          <Card key={titleKey}>
            <CardContent className="space-y-2 pt-6 sm:pt-6">
              <Icon className="h-6 w-6 text-qf-primary" />
              <p className="font-semibold">{t(titleKey)}</p>
              <p className="text-sm text-muted-foreground">{t(descriptionKey)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
