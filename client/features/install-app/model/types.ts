export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }

  interface Navigator {
    standalone?: boolean;
  }
}

export interface InstallPromptState {
  promptEvent: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
}

export type InstallEnvironment =
  'server' | 'standalone' | 'in-app-browser' | 'ios-safari' | 'ios-other-browser' | 'other';

export interface InstallEnvironmentInput {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  isStandalone: boolean;
}

export type InstallMode = 'hidden' | 'prompt' | 'ios';
