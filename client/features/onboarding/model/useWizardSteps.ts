import { useState } from 'react';
import type { EmploymentType } from '@/entities/settings';
import {
  FIRST_DETAILED_STEP,
  resolveStage,
  resolveTotalSteps,
  type OnboardingPath,
  type OnboardingStage,
} from './stage';

interface UseWizardStepsResult {
  step: number;
  totalSteps: number;
  stage: OnboardingStage;
  employmentType: EmploymentType;
  chooseEmploymentType: (type: EmploymentType) => void;
  startDetailed: () => void;
  next: () => void;
  back: () => void;
}

export function useWizardSteps(): UseWizardStepsResult {
  const [step, setStep] = useState(1);
  const [path, setPath] = useState<OnboardingPath>('quick');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const totalSteps = resolveTotalSteps(employmentType, path);

  function chooseEmploymentType(type: EmploymentType) {
    setEmploymentType(type);
    setPath('quick');
    setStep(2);
  }

  function startDetailed() {
    setPath('detailed');
    setStep(FIRST_DETAILED_STEP);
  }

  function next() {
    setStep((current) => Math.min(totalSteps, current + 1));
  }

  function back() {
    if (step <= 1) return;
    if (path === 'detailed' && step === FIRST_DETAILED_STEP) {
      setPath('quick');
      return;
    }
    setStep((current) => current - 1);
  }

  return {
    step,
    totalSteps,
    stage: resolveStage(employmentType, path, step),
    employmentType,
    chooseEmploymentType,
    startDetailed,
    next,
    back,
  };
}
