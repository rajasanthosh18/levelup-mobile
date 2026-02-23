import { create } from 'zustand';

type AppState = {
  /** Whether the user has completed onboarding. */
  onboardingDone: boolean;
  setOnboardingDone: (done: boolean) => void;
};

export const useAppStore = create<AppState>((set) => ({
  onboardingDone: false,
  setOnboardingDone: (done) => set({ onboardingDone: done }),
}));
