export interface AppNotification {
  id: number
  kind: string
  title: string
  body: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

export interface NotificationsList {
  items: AppNotification[]
  unread: number
}
