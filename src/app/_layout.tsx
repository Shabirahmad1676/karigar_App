// src/app/_layout.tsx
import React from "react";
import { Slot } from "expo-router";
import { AuthProvider } from "../features/auth/store";
import { AuthGateModal } from "../components/shared/AuthGateModel";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GlobalSuccessModal } from "../components/ui/GlobalSuccessModal";
import { GlobalLoadingOverlay } from "../components/ui/GlobalLoadingOverlay";

// Establish aggressive caching threshold parameters
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24,    // Replaces cacheTime in newer TanStack versions
      staleTime: 1000 * 60 * 10,      // Trust active cache data completely for 10 minutes
      refetchOnWindowFocus: false,    // Prevent noisy layout loop polling ticks
    },
  },
});

// Provision the automated local asynchronous storage ledger persister
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "KARIGAR_OFFLINE_CACHE_LEDGER",
  throttleTime: 1000,
});

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* App Content routing layout slot */}
        <Slot />
        <GlobalSuccessModal />
        <GlobalLoadingOverlay />
        {/* Global state-controlled bottom sheet container */}
        <AuthGateModal />
      </AuthProvider>
    </QueryClientProvider>
  );
}