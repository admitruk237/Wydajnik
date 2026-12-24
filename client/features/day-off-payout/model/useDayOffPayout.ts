import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useMarkDayOffPaidMutation } from '@/entities/entry';

interface UseDayOffPayoutResult {
  payingEntryId: string | null;
  handlePaidClick: (entryId: string) => void;
}

export function useDayOffPayout(): UseDayOffPayoutResult {
  const t = useTranslations('dayOffPayout');
  const markDayOffPaidMutation = useMarkDayOffPaidMutation();

  function handlePaidClick(entryId: string) {
    markDayOffPaidMutation.mutate(entryId, {
      onSuccess: () => toast.success(t('paidToast')),
      onError: () => toast.error(t('paidError')),
    });
  }

  return {
    payingEntryId: markDayOffPaidMutation.isPending
      ? (markDayOffPaidMutation.variables ?? null)
      : null,
    handlePaidClick,
  };
}
