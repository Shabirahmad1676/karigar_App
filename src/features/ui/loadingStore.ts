// src/features/ui/loadingStore.ts
import { create } from "zustand";

interface LoadingConfig {
  message: string;        // e.g., "Authenticating credentials..."
  subMessage?: string;    // e.g., "Securing your session token on the fleet network"
}

interface LoadingStore {
  isActive: boolean;
  config: LoadingConfig;
  startLoading: (config: LoadingConfig) => void;
  stopLoading: () => void;
}

export const useLoadingStore = create<LoadingStore>((set) => ({
  isActive: false,
  config: {
    message: "Processing request...",
    subMessage: "Please wait a moment",
  },
  startLoading: (config) => set({ isActive: true, config }),
  stopLoading: () => set({ isActive: false }),
}));