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

    // 1. Join Chat Room
    socket.emit('join_chat_room', { roomId });

    // 2. Attach Listener for Incoming Real-Time Messages
    const handleReceiveMessage = (newMessage: Message) => {
      onMessageReceived(newMessage);
    };

    socket.on('receive_message', handleReceiveMessage);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [roomId, onMessageReceived]);

  const sendMessage = (senderId: number, text: string) => {
    if (roomId) {
      socket.emit('send_message', {
        roomId,
        senderId,
        text,
      });
    }
  };

  return { sendMessage };
};