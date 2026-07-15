import { useMutation } from '@tanstack/react-query';
import { completeOnboarding } from './settings';

export function useCompleteOnboardingMutation() {
  return useMutation({ mutationFn: completeOnboarding });
}
