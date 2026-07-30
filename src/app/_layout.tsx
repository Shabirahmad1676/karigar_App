// app/_layout.tsx
import React, { useEffect } from "react";
import { router, Slot } from "expo-router";
import { AuthProvider } from "../features/auth/store";
import { AuthGateModal } from "../components/shared/AuthGateModel";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { GlobalSuccessModal } from "../components/ui/GlobalSuccessModal";
import { GlobalLoadingOverlay } from "../components/ui/GlobalLoadingOverlay";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24,
      staleTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
    },
  },
});

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "KARIGAR_OFFLINE_CACHE_LEDGER",
  throttleTime: 1000,
});

export default function RootLayout() {
  useEffect(() => {
    // Handle notification tap (deep linking)
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data as Record<string, any>;

      if (data?.jobId || data?.screen) {
        SecureStore.getItemAsync("authUser").then((storedUser) => {
          if (!storedUser) return;
          const user = JSON.parse(storedUser);

          if (data.screen === "chat" || data.screen?.includes("chat")) {
            const chatPath =
              user.role === "TECHNICIAN"
                ? `/(technician)/chat/${data.jobId}`
                : `/(client)/chat/${data.jobId}`;

            router.push({
              pathname: chatPath as any,
              params: {
                jobId: String(data.jobId),
                currentUserId: String(user.id),
                jobTitle: String(data.title || `Job #${data.jobId}`),
              },
            });
          } else if (data.screen === "available_jobs" && user.role === "TECHNICIAN") {
            router.push("/(technician)");
          } else if (data.jobId) {
            const detailsPath =
              user.role === "TECHNICIAN"
                ? `/(technician)`
                : `/(client)/jobs/${data.jobId}`;
            router.push(detailsPath as any);
          }
        });
      }
    }
  );
    return () => {
      responseSubscription.remove();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Slot />
        <GlobalSuccessModal />
        <GlobalLoadingOverlay />
        <AuthGateModal />
      </AuthProvider>
    </QueryClientProvider>
  );
}