import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { api, quietly } from '../lib/api'

export type Notice = { id: string; title: string; body: string; time: string; read: boolean }
type NoticeValue = { notices: Notice[]; unread: number; addNotice: (title: string, body: string) => void; markRead: (id: string) => void }
const NotificationContext = createContext<NoticeValue | null>(null)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>(() => {
    try { return JSON.parse(localStorage.getItem('groovy-notices') || localStorage.getItem('zepto-notices') || '[]') as Notice[] } catch { return [] }
  })
  const persist = (next: Notice[]) => {
    setNotices(next)
    localStorage.setItem('groovy-notices', JSON.stringify(next))
  }
  const value = useMemo<NoticeValue>(() => ({
    notices,
    unread: notices.filter(notice => !notice.read).length,
    addNotice: (title, body) => {
      const notice = { id: crypto.randomUUID(), title, body, time: 'Just now', read: false }
      persist([notice, ...notices])
      void quietly(() => api.post('/notifications', { title, body }))
    },
    markRead: id => persist(notices.map(notice => notice.id === id ? { ...notice, read: true } : notice)),
  }), [notices])
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotifications() {
  const value = useContext(NotificationContext)
  if (!value) throw new Error('useNotifications must be used within NotificationProvider')
  return value
}
