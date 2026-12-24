import { useMemo } from 'react';
import type { Threshold } from '@/shared/types/pay';
import type { ScaleSegment } from '@/shared/ui/segmented-scale';
import { useContractSettingsQuery } from '@/entities/contract-settings';
import type { UserSettings } from '@/entities/settings';
import {
  buildLadderSegments,
  calculateActiveProgress,
  findActiveIndex,
  resolveLadderMarker,
  sortThresholds,
  type LadderMarker,
} from './ladder';

interface UseThresholdLadderResult {
  segments: ScaleSegment[];
  activeIndex: number | null;
  activeProgress: number;
  marker: LadderMarker;
  hasLadder: boolean;
  configuredThresholds: Threshold[] | undefined;
}

export function useThresholdLadder(
  settings: UserSettings,
  productivity: number | null
): UseThresholdLadderResult {
  const isContract = settings.employmentType === 'umowa_o_prace';
  const contractSettingsQuery = useContractSettingsQuery({ enabled: isContract });
  const contractThresholds = contractSettingsQuery.data?.akordThresholds;

  const ladder = useMemo<Threshold[]>(
    () => sortThresholds(isContract ? (contractThresholds ?? []) : settings.thresholds),
    [isContract, contractThresholds, settings.thresholds]
  );

  const activeIndex = findActiveIndex(ladder, productivity);

  const segments = useMemo(
    () => buildLadderSegments(ladder, settings.currency),
    [ladder, settings.currency]
  );

  return {
    segments,
    activeIndex,
    activeProgress: calculateActiveProgress(ladder, activeIndex, productivity),
    marker: resolveLadderMarker(ladder, activeIndex, productivity),
    hasLadder: ladder.length > 0,
    configuredThresholds: isContract ? contractThresholds : settings.thresholds,
  };
}
