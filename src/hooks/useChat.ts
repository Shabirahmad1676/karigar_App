// hooks/useChat.ts
import { useState, useEffect, useCallback } from 'react';
import { fetchChatRoomAndMessages, Message } from '../features/services/chatService';
import { useChatSocket } from './useChatHooks';

export const useChat = (jobId: number, currentUserId: number, authToken: string) => {
  const [roomId, setRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const handleMessageReceived = useCallback((newMessage: Message) => {
    setMessages((prev) => {
      // Prevent duplicate rendering if already in state
      if (prev.some((m) => m.id === newMessage.id)) return prev;
      return [...prev, newMessage];
    });
  }, []);

  const { sendMessage: emitSocketMessage } = useChatSocket({
    roomId,
    onMessageReceived: handleMessageReceived,
  });

  useEffect(() => {
    let isMounted = true;
    const initChat = async () => {
      try {
        setLoading(true);
        const data = await fetchChatRoomAndMessages(jobId, authToken);
        if (isMounted) {
          setRoomId(data.room.id);
          setMessages(data.messages || []);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err?.response?.data?.message || 'Failed to load chat history.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (jobId) {
      initChat();
    }

    return () => {
      isMounted = false;
    };
  }, [jobId, authToken]);

  const dispatchMessage = (text: string) => {
    if (!text.trim() || !roomId) return;
    emitSocketMessage(currentUserId, text.trim());
  };

  return {
    messages,
    loading,
    error,
    dispatchMessage,
  };
};