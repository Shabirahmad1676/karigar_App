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
import { registerForPushNotificationsAsync } from "../lib/notifications";

// FIX 1: Configure how incoming notifications behave using modern notification options
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Establish caching threshold parameters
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
    // 1. Register push token
    registerForPushNotificationsAsync();

    // 2. Handle tapping on a notification
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        // FIX 2: Explicitly cast data payload to safely read custom properties
        const data = response.notification.request.content.data as Record<string, any>;

        if (data?.jobId) {
          // Retrieve current cached user to route properly
          SecureStore.getItemAsync("authUser").then((storedUser) => {
            if (storedUser) {
              const user = JSON.parse(storedUser);
              const chatPath =
                user.role === "TECHNICIAN"
                  ? `/(technician)/chat/${data.jobId}`
                  : `/(client)/chat/${data.jobId}`;

              // FIX 3: Ensure all params explicitly evaluate to string values
              router.push({
                pathname: chatPath as any,
                params: {
                  jobId: String(data.jobId),
                  currentUserId: String(user.id),
                  jobTitle: String(data.title || `Job #${data.jobId}`),
                },
              });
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