import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import Modal from '../molecules/Modal'
import Button from '../atoms/Button'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../../hooks/useNotifications'
import { formatDate } from '../../lib/dates'
import type { AppNotification } from '../../types/notification'

export default function NotificationsBell() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { data } = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const items = data?.items ?? []
  const unread = data?.unread ?? 0

  function handleOpenItem(notification: AppNotification) {
    if (!notification.read_at) markRead.mutate(notification.id)
    setOpen(false)
    if (notification.link) navigate(notification.link)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
        aria-label="Notificaciones"
      >
        <span className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </span>
        Notificaciones
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Notificaciones">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {unread > 0 ? `${unread} sin leer` : 'Todo al día'}
            </p>
            {unread > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => markAll.mutate()}
                loading={markAll.isPending}
              >
                <CheckCheck className="h-4 w-4" />
                Marcar todas
              </Button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No tienes notificaciones.
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {items.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenItem(notification)}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition-colors ${
                      notification.read_at
                        ? 'border-slate-200 bg-white hover:bg-slate-50'
                        : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100'
                    }`}
                  >
                    <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
                      {!notification.read_at && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      )}
                      {notification.title}
                    </p>
                    {notification.body && (
                      <p className="mt-1 text-xs text-slate-600">{notification.body}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDate(notification.created_at, { withTime: true })}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  )
}
