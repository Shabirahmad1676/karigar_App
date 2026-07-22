// features/services/chatService.ts
import { apiClient } from '../../lib/apiClient';

export interface Message {
  id: number;
  roomId: number;
  senderId: number;
  text: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChatRoomResponse {
  room: {
    id: number;
    jobId: number;
    createdAt: string;
  };
  messages: Message[];
}

export const fetchChatRoomAndMessages = async (
  jobId: number,
  token?: string
): Promise<ChatRoomResponse> => {
  // apiClient automatically attaches the Bearer token via interceptors
  const response = await apiClient.get(`/chat/job/${jobId}`);
  return response.data;
};