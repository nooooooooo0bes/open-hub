import { create } from 'zustand'
import { io } from 'socket.io-client'
import { useAuthStore } from './authStore'

const useSocketStore = create((set, get) => ({
  socket: null,
  isConnected: false,
  onlineUsers: new Set(),
  typingUsers: new Map(),

  connect: () => {
    const { token } = useAuthStore.getState()
    if (!token || get().socket) return

    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3001', {
      auth: { token },
      transports: ['websocket', 'polling']
    })

    socket.on('connect', () => {
      console.log('Connected to server')
      set({ isConnected: true })
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from server')
      set({ isConnected: false })
    })

    socket.on('user_status_update', ({ userId, status }) => {
      const onlineUsers = new Set(get().onlineUsers)
      if (status === 'online') {
        onlineUsers.add(userId)
      } else {
        onlineUsers.delete(userId)
      }
      set({ onlineUsers })
    })

    socket.on('user_typing', ({ userId, typing }) => {
      const typingUsers = new Map(get().typingUsers)
      if (typing) {
        typingUsers.set(userId, Date.now())
      } else {
        typingUsers.delete(userId)
      }
      set({ typingUsers })
    })

    socket.on('new_message', (message) => {
      // Handle new message - this will be used by message components
      const event = new CustomEvent('newMessage', { detail: message })
      window.dispatchEvent(event)
    })

    socket.on('error', (error) => {
      console.error('Socket error:', error)
    })

    set({ socket })
  },

  disconnect: () => {
    const { socket } = get()
    if (socket) {
      socket.disconnect()
      set({ 
        socket: null, 
        isConnected: false, 
        onlineUsers: new Set(),
        typingUsers: new Map()
      })
    }
  },

  joinChat: (chatId) => {
    const { socket } = get()
    if (socket) {
      socket.emit('join_chat', chatId)
    }
  },

  leaveChat: (chatId) => {
    const { socket } = get()
    if (socket) {
      socket.emit('leave_chat', chatId)
    }
  },

  sendMessage: (chatId, content, type = 'text') => {
    const { socket } = get()
    if (socket) {
      socket.emit('send_message', { chatId, content, type })
    }
  },

  startTyping: (chatId) => {
    const { socket } = get()
    if (socket) {
      socket.emit('typing_start', chatId)
    }
  },

  stopTyping: (chatId) => {
    const { socket } = get()
    if (socket) {
      socket.emit('typing_stop', chatId)
    }
  },

  updateStatus: (status) => {
    const { socket } = get()
    if (socket) {
      socket.emit('update_status', status)
    }
  },

  isUserOnline: (userId) => {
    return get().onlineUsers.has(userId)
  },

  isUserTyping: (userId) => {
    const typingUsers = get().typingUsers
    const lastTyping = typingUsers.get(userId)
    if (!lastTyping) return false
    
    // Consider user typing if last typing event was within 3 seconds
    return Date.now() - lastTyping < 3000
  }
}))

export { useSocketStore }