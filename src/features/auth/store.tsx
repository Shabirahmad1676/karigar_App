import React, { createContext, useContext, useState, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import { apiClient } from "../../lib/apiClient";
import { socket } from "../../lib/socketClient";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

interface User {
  id: number;
  name: string;
  email: string;
  role: "CLIENT" | "ADMIN" | "TECHNICIAN";
  phone?: string;
  verificationStatus?: string;
  isVerified?: boolean;
  isWorking?: boolean;
  tier?: "FREE" | "PREMIUM";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isGuest: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  setAsGuest: () => void;
  triggerAuthModal: (() => void) | null;
  registerModalTrigger: (trigger: () => void) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper function to register device push token to backend API
const registerForPushNotificationsAsync = async () => {
  try {
    // 1. Guard against unauthenticated calls
    const authToken = await SecureStore.getItemAsync("authToken");
    if (!authToken) {
      console.log("Skipping push token sync: User is not authenticated.");
      return;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.warn("Failed to obtain push token permissions from user.");
      return;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const pushToken = tokenData.data;
    const platform = Platform.OS.toUpperCase();

    // ✅ FIXED ENDPOINT: /auth/push-token (apiClient already prefixes /api)
    await apiClient.post("/auth/push-token", { pushToken, platform });
    console.log("Device push token synchronized successfully:", pushToken);
  } catch (error: any) {
    console.error(
      "Error during background push token registration:",
      error?.response?.data || error?.message || error
    );
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [triggerAuthModal, setTriggerAuthModal] = useState<(() => void) | null>(null);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const storedToken = await SecureStore.getItemAsync("authToken");
        const storedUser = await SecureStore.getItemAsync("authUser");

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
          setIsGuest(false);

          // Attach Bearer token to default Axios instance
          apiClient.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;

          // Connect Socket.io session
          socket.auth = { token: storedToken };
          if (!socket.connected) {
            socket.connect();
            socket.emit("join", { userId: parsedUser.id, role: parsedUser.role });
          }

          // Register push token now that session is active
          await registerForPushNotificationsAsync();
        }
      } catch (e) {
        console.error("Failed to restore token", e);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, []);

  const login = async (newToken: string, newUser: User) => {
    await SecureStore.setItemAsync("authToken", newToken);
    await SecureStore.setItemAsync("authUser", JSON.stringify(newUser));

    // Set authorization header immediately for subsequent API requests
    apiClient.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;

    setToken(newToken);
    setUser(newUser);
    setIsGuest(false);

    socket.auth = { token: newToken };
    if (!socket.connected) {
      socket.connect();
      socket.emit("join", { userId: newUser.id, role: newUser.role });
    }

    // Register push token immediately after successful login
    registerForPushNotificationsAsync();
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync("authToken");
    await SecureStore.deleteItemAsync("authUser");

    delete apiClient.defaults.headers.common["Authorization"];

    setToken(null);
    setUser(null);
    setIsGuest(true);

    if (socket.connected) {
      socket.disconnect();
    }
  };

  const setAsGuest = () => {
    setIsGuest(true);
  };

  const registerModalTrigger = (trigger: () => void) => {
    setTriggerAuthModal(() => trigger);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isGuest,
        isLoading,
        login,
        logout,
        setAsGuest,
        triggerAuthModal,
        registerModalTrigger,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};