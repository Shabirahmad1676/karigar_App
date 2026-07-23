import { useEffect } from 'react';
import { socket } from '../lib/socketClient';
import { Message } from '../features/services/chatService';

interface UseChatSocketProps {
  roomId: number | null;
  onMessageReceived: (message: Message) => void;
}

export const useChatSocket = ({ roomId, onMessageReceived }: UseChatSocketProps) => {
  useEffect(() => {
    if (!roomId) return;

    const joinRoom = () => {
      socket.emit("join_chat_room", { roomId });
    };

    // Join immediately if connected
    if (socket.connected) {
      joinRoom();
    }

    // Automatically re-join if socket disconnects and reconnects
    socket.on("connect", joinRoom);
    socket.on("receive_message", onMessageReceived);

    return () => {
      socket.off("connect", joinRoom);
      socket.off("receive_message", onMessageReceived);
    };
  }, [roomId, onMessageReceived]);

  const sendMessage = (senderId: number, text: string) => {
    if (roomId && socket.connected) {
      socket.emit("send_message", {
        roomId,
        senderId,
        text,
      });
    }
  };

  return { sendMessage };
};