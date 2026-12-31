'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { io, Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '@/types/socket'
import { getClientSocketBaseUrl } from '@/lib/socket-config'

type SocketInstance = Socket<ServerToClientEvents, ClientToServerEvents>

interface SocketContextType {
  socket: SocketInstance | null
  isConnected: boolean
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
})

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider')
  }
  return context
}

interface SocketProviderProps {
  children: ReactNode
}

export function SocketProvider({ children }: SocketProviderProps) {
  const { data: session } = useSession()
  const [socket, setSocket] = useState<SocketInstance | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!session?.user?.id) {
      return
    }

    // Initialize socket connection
    const socketInstance: SocketInstance = io(getClientSocketBaseUrl(), {
      path: '/api/socketio',
      addTrailingSlash: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    })

    socketInstance.on('connect', () => {
      console.log('Socket connected')
      setIsConnected(true)
      
      // Join user-specific room
      if (session?.user?.id) {
        socketInstance.emit('join', session.user.id)
      }
    })

    socketInstance.on('disconnect', () => {
      console.log('Socket disconnected')
      setIsConnected(false)
    })

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
    })

    setSocket(socketInstance)

    return () => {
      if (socketInstance && session?.user?.id) {
        socketInstance.emit('leave', session.user.id)
        socketInstance.disconnect()
      }
    }
  }, [session?.user?.id])

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  )
}
