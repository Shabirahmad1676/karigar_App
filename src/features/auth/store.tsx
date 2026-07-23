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

// Helper function to register physical device push tokens to your backend API
const registerForPushNotificationsAsync = async () => {
  try {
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

    // Grab the address string targeting Expo's cloud servers
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const pushToken = tokenData.data;
    const platform = Platform.OS.toUpperCase(); // 'IOS' or 'ANDROID'

    // Dispatch payload synchronization directly to your new backend route
    await apiClient.post("/api/auth/push-token", { pushToken, platform });
    console.log("Device push token synchronized successfully:", pushToken);
  } catch (error) {
    console.error("Error during background push token registration:", error);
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

          // Configure API client headers for subsequent network transactions
          apiClient.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;

          // Inject authorization context safely before spawning connections
          socket.auth = { token: storedToken };
          if (!socket.connected) {
            socket.connect();
            socket.emit("join", { userId: parsedUser.id, role: parsedUser.role });
            console.log(`⚡ Socket connected. Aligned server room for user: ${parsedUser.id}`);
          }

          // Automatically sync push tokens in background upon returning session validation
          registerForPushNotificationsAsync();
        } else {
          setIsGuest(false);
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
    try {
      await SecureStore.setItemAsync("authToken", newToken);
      await SecureStore.setItemAsync("authUser", JSON.stringify(newUser)); 
      
      setToken(newToken);
      setUser(newUser);
      setIsGuest(false);

      // Inject explicit request validation context to client engine instances
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;

      // Connect socket cleanly with parameters
      socket.auth = { token: newToken };
      if (!socket.connected) {
        socket.connect();
        socket.emit("join", { userId: newUser.id, role: newUser.role });
        console.log(`⚡ Socket connected via login. Aligned server room for user: ${newUser.id}`);
      }

      // Register push token for multi-device support upon login
      await registerForPushNotificationsAsync();
    } catch (err) {
      console.error("Critical login authentication execution failure:", err);
      throw err;
    }
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync("authToken");
    await SecureStore.deleteItemAsync("authUser");
    
    // Clear credentials inside global network configuration instances
    delete apiClient.defaults.headers.common["Authorization"];

    setToken(null);
    setUser(null);
    setIsGuest(true);

    // Disconnect stream interfaces securely to block unauthorized background events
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
    <AuthContext.Provider value={{ 
      user, token, isGuest, isLoading, login, logout, setAsGuest, triggerAuthModal, registerModalTrigger 
    }}>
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
