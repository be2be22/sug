'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { io, type Socket } from 'socket.io-client'

export interface ConfigDTO {
  id: string
  name: string
  uuid: string
  type: 'vless' | 'vmess'
  address: string
  port: number
  path: string
  sni: string
  host: string
  encryption: string
  security: string
  alterId: number
  enabled: boolean
  shareUrl: string
  usedBytes: string
  lastUsedAt: string | null
  createdAt: string
}

export interface SystemStats {
  cpu: {
    usage: number
    cores: number
    model: string
    loadAvg1: number
    loadAvg5: number
    loadAvg15: number
    uptime: number
  }
  memory: {
    total: number
    free: number
    used: number
    usage: number
  }
}

export interface Stats {
  total: number
  active: number
  disabled: number
  totalBytes: string
  timestamp: string
  system?: SystemStats
}

export interface GenerateConfigPayload {
  name?: string
  type?: 'vless' | 'vmess'
  path?: string
  port?: number
}

interface UseConfigSocketReturn {
  isConnected: boolean
  configs: ConfigDTO[]
  stats: Stats | null
  generateConfig: (payload: GenerateConfigPayload) => Promise<ConfigDTO | null>
  deleteConfig: (id: string) => Promise<boolean>
  toggleConfig: (id: string, enabled: boolean) => Promise<boolean>
  registerUsage: (id: string, bytes: number) => Promise<boolean>
  error: string | null
}

export function useConfigSocket(): UseConfigSocketReturn {
  const [isConnected, setIsConnected] = useState(false)
  const [configs, setConfigs] = useState<ConfigDTO[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
      timeout: 10000,
    })
    socketRef.current = socket

    socket.on('connect', () => setIsConnected(true))
    socket.on('disconnect', () => setIsConnected(false))
    socket.on('connect_error', (err: any) => {
      setError(`WebSocket connection error: ${err?.message ?? 'unknown'}`)
    })

    socket.on('config-list-updated', (list: ConfigDTO[]) => {
      setConfigs(list)
    })

    socket.on('config-generated', (_c: ConfigDTO) => {
      // list-update همین کار را می‌کند
    })

    socket.on('config-updated', (_c: ConfigDTO) => {
      // list-update همین کار را می‌کند
    })

    socket.on('config-deleted', (_p: { id: string }) => {
      // list-update همین کار را می‌کند
    })

    socket.on('stats-update', (s: Stats) => setStats(s))

    socket.on('config-error', (p: { message: string }) => {
      setError(p.message)
    })

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
      socketRef.current = null
    }
  }, [])

  const generateConfig = useCallback(
    (payload: GenerateConfigPayload): Promise<ConfigDTO | null> => {
      return new Promise((resolve, reject) => {
        const socket = socketRef.current
        if (!socket || !socket.connected) {
          reject(new Error('WebSocket not connected'))
          return
        }
        const timeout = setTimeout(() => {
          reject(new Error('timeout waiting for server response'))
        }, 10000)
        socket.emit(
          'generate-config',
          payload,
          (r: { ok: boolean; config?: ConfigDTO; error?: string }) => {
            clearTimeout(timeout)
            if (r?.ok && r.config) resolve(r.config)
            else reject(new Error(r?.error ?? 'failed to generate config'))
          }
        )
      })
    },
    []
  )

  const deleteConfig = useCallback((id: string): Promise<boolean> => {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current
      if (!socket || !socket.connected) {
        reject(new Error('WebSocket not connected'))
        return
      }
      const timeout = setTimeout(() => reject(new Error('timeout')), 8000)
      socket.emit(
        'delete-config',
        { id },
        (r: { ok: boolean; error?: string }) => {
          clearTimeout(timeout)
          if (r?.ok) resolve(true)
          else reject(new Error(r?.error ?? 'failed to delete'))
        }
      )
    })
  }, [])

  const toggleConfig = useCallback(
    (id: string, enabled: boolean): Promise<boolean> => {
      return new Promise((resolve, reject) => {
        const socket = socketRef.current
        if (!socket || !socket.connected) {
          reject(new Error('WebSocket not connected'))
          return
        }
        const timeout = setTimeout(() => reject(new Error('timeout')), 8000)
        socket.emit(
          'toggle-config',
          { id, enabled },
          (r: { ok: boolean; error?: string }) => {
            clearTimeout(timeout)
            if (r?.ok) resolve(true)
            else reject(new Error(r?.error ?? 'failed to toggle'))
          }
        )
      })
    },
    []
  )

  const registerUsage = useCallback(
    (id: string, bytes: number): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = socketRef.current
        if (!socket || !socket.connected) {
          resolve(false)
          return
        }
        socket.emit('register-usage', { id, bytes }, () => resolve(true))
      })
    },
    []
  )

  return {
    isConnected,
    configs,
    stats,
    generateConfig,
    deleteConfig,
    toggleConfig,
    registerUsage,
    error,
  }
}
