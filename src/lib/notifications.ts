import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { apiClient } from "./apiClient";

export async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    console.log("[Push Notification] Skipping: Physical device required for push tokens.");
    return;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== "granted") {
    console.warn("[Push Notification] Permission for push notifications was denied!");
    return;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenData.data;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    // Sync with updated backend multi-device route via apiClient
    await apiClient.post("/auth/push-token", {
      pushToken,
      platform: Platform.OS,
    });

    return pushToken;
  } catch (error) {
    console.error("[Push Notification Registration Error]:", error);
  }
}