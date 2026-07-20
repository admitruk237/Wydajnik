import { Card, CardContent } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { MonthTable } from '@/widgets/month-table';
import type { MonthResponse } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';

interface Props {
  loading: boolean;
  data: MonthResponse | null;
  settings: UserSettings | null;
  onEdit: (date: string) => void;
}

export function MonthTableSection({ loading, data, settings, onEdit }: Props) {
  return (
    <Card>
      <CardContent className="pt-4 sm:pt-6">
        {loading || !data || !settings ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <MonthTable days={data.days} monthly={data.monthly} settings={settings} onEdit={onEdit} />
        )}
      </CardContent>
    </Card>
  );
}
