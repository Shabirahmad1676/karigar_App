// lib/notifications.ts
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { apiClient } from "./apiClient";

export async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    console.log("[Push Notification] Skipping: Must use physical device.");
    return;
  }

  // 1. Check user authentication first to avoid 401 Unauthorized errors
  const authToken = await SecureStore.getItemAsync("authToken");
  if (!authToken) {
    console.log("[Push Notification] Skipping token sync: No authenticated user session.");
    return;
  }

  // 2. Request permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("[Push Notification] Permission denied.");
    return;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    // 3. Obtain Expo Push Token
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenData.data;

    // 4. Set up Android Channel
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    // 5. Sync token to backend (/api/auth/push-token)
    await apiClient.post("/auth/push-token", {
      pushToken,
      platform: Platform.OS,
    });

    console.log("[Push Notification] Token synced successfully:", pushToken);
    return pushToken;
  } catch (error: any) {
    console.warn(
      "[Push Notification Registration Failed]:",
      error?.response?.data || error?.message || error
    );
  }
} 