// src/features/ui/successStore.ts
import { create } from "zustand";

interface SuccessConfig {
  title: string;
  description: string;
  buttonLabel?: string;
  onAction?: () => void;
}

interface SuccessStore {
  isVisible: boolean;
  config: SuccessConfig;
  triggerSuccess: (config: SuccessConfig) => void;
  dismissSuccess: () => void;
}

export const useSuccessStore = create<SuccessStore>((set) => ({
  isVisible: false,
  config: {
    title: "",
    description: "",
    buttonLabel: "Continue",
    onAction: () => {},
  },
  triggerSuccess: (config) =>
    set({
      isVisible: true,
      config: {
        buttonLabel: "Continue", // baseline default fallback
        ...config,
      },
    }),
  dismissSuccess: () => set({ isVisible: false }),
}));