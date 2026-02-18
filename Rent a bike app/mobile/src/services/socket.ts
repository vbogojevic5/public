import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import * as storage from './storage';


function getSocketUrl(): string {
  if (Platform.OS === 'web') {
    return 'http://localhost:5000';
  }
  if (process.env.EXPO_PUBLIC_API_URL) {
    const url = process.env.EXPO_PUBLIC_API_URL;
    return url.replace(/\/api\/?$/, '') || url;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000';
  }
  return 'http://localhost:5000';
}

let socket: Socket | null = null;

export async function getSocket(): Promise<Socket | null> {
  if (socket?.connected) return socket;

  const token = await storage.getItem('accessToken');
  if (!token) return null;

  const url = getSocketUrl();
  socket = io(url, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
