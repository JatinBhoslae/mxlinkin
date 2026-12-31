import { Server as NetServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { NextApiResponse } from 'next';
import { streamAnalytics } from './stream-analytics';
import { getSocketCorsOrigins } from './socket-config';

const globalForSocket = globalThis as unknown as {
  __linkedinSocketIO?: SocketIOServer;
};

export type NextApiResponseServerIO = NextApiResponse & {
  socket: {
    server: NetServer & {
      io?: SocketIOServer;
    };
  };
};

export const initSocketServer = (res: NextApiResponseServerIO) => {
  if (res.socket.server.io == null && globalForSocket.__linkedinSocketIO != null) {
    res.socket.server.io = globalForSocket.__linkedinSocketIO;
  }

  if (!res.socket.server.io) {
    console.log('Initializing Socket.io server...');
    
    const io = new SocketIOServer(res.socket.server, {
      path: '/api/socketio',
      addTrailingSlash: false,
      cors: {
        origin: getSocketCorsOrigins(),
        methods: ['GET', 'POST'],
      },
    });

    // Live streaming event handlers
    io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      // Join a live stream room
      socket.on('join-stream', async ({ streamId, userId, streamType }) => {
        socket.join(`stream:${streamId}`);
        console.log(`User ${userId} joined stream ${streamId}`);
        
        // Track analytics
        await streamAnalytics.trackViewerJoin(streamId, userId, streamType || 'event');
        
        // Notify others of new viewer
        socket.to(`stream:${streamId}`).emit('viewer-joined', { userId });
        
        // Send current viewer count and update peak
        io.in(`stream:${streamId}`).allSockets().then(async (sockets) => {
          const count = sockets.size;
          io.to(`stream:${streamId}`).emit('viewer-count', { count });
          await streamAnalytics.updatePeakViewers(streamId, count);
        });
      });

      // Leave a live stream room
      socket.on('leave-stream', async ({ streamId, userId }) => {
        socket.leave(`stream:${streamId}`);
        console.log(`User ${userId} left stream ${streamId}`);
        
        // Track analytics
        await streamAnalytics.trackViewerLeave(streamId, userId);
        
        // Notify others of viewer leaving
        socket.to(`stream:${streamId}`).emit('viewer-left', { userId });
        
        // Send updated viewer count
        io.in(`stream:${streamId}`).allSockets().then((sockets) => {
          io.to(`stream:${streamId}`).emit('viewer-count', { count: sockets.size });
        });
      });

      // Send chat message
      socket.on('chat-message', async ({ streamId, message, userId, userName }) => {
        const chatMessage = {
          id: `msg-${Date.now()}-${socket.id}`,
          userId,
          userName,
          message,
          timestamp: new Date().toISOString(),
        };
        
        // Track analytics
        await streamAnalytics.trackChatMessage(streamId, userId);
        
        // Broadcast to all users in the stream
        io.to(`stream:${streamId}`).emit('chat-message', chatMessage);
      });

      // Send emoji reaction
      socket.on('emoji-reaction', async ({ streamId, emoji, userId }) => {
        // Track analytics
        await streamAnalytics.trackReaction(streamId, userId);
        
        // Broadcast to all users in the stream (including sender for consistency)
        io.to(`stream:${streamId}`).emit('emoji-reaction', {
          emoji,
          userId,
          timestamp: new Date().toISOString(),
        });
      });

      // Stream status updates
      socket.on('stream-status', ({ streamId, status }) => {
        io.to(`stream:${streamId}`).emit('stream-status', { status });
      });

      // Disconnect handler
      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    res.socket.server.io = io;
    globalForSocket.__linkedinSocketIO = io;
  } else {
    console.log('Socket.io server already running');
  }
  
  return res.socket.server.io;
};

export function getSocketServerInstance(): SocketIOServer | null {
  return globalForSocket.__linkedinSocketIO ?? null;
}
