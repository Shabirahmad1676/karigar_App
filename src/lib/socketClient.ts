import { io } from "socket.io-client";
import { Platform } from "react-native";

const LAPTOP_WIFI_IP = "10.151.82.189"; 
const HOST = Platform.OS === 'web' ? 'localhost' : LAPTOP_WIFI_IP;

export const socket = io(`https://karigar-api.duckdns.org`, {
  autoConnect: false,
  transports: ["websocket"],
});

// Helper to refresh socket auth token dynamically
export const connectSocketWithToken = (token: string, userId: number, role: string) => {
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
    socket.emit("join", { userId, role });
  }
};