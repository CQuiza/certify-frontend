import api from './api'
import type { NotificationsList } from '../types/notification'

export const notificationService = {
  list: async (limit = 20): Promise<NotificationsList> => {
    const { data } = await api.get<NotificationsList>('/notifications', {
      params: { limit },
    })
    return data
  },

  markRead: async (id: number): Promise<{ ok: boolean }> => {
    const { data } = await api.post<{ ok: boolean }>(`/notifications/${id}/read`)
    return data
  },

  markAllRead: async (): Promise<{ updated: number }> => {
    const { data } = await api.post<{ updated: number }>('/notifications/read-all')
    return data
  },
}
