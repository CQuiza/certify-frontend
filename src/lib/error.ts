import type { AxiosError } from 'axios'

type ApiDetail =
  | string
  | { code?: string; message?: string }
  | Array<{ msg?: string }>
  | undefined

export function getErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'isAxiosError' in err) {
    const axiosErr = err as AxiosError<{ detail?: ApiDetail }>
    const detail = axiosErr.response?.data?.detail
    if (typeof detail === 'string' && detail) return detail
    if (detail && typeof detail === 'object') {
      if (Array.isArray(detail)) {
        const messages = detail.map((item) => item?.msg).filter(Boolean)
        if (messages.length) return messages.join('; ')
      } else if (typeof detail.message === 'string') {
        return detail.message
      }
    }
  }
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  return 'Ocurrió un error inesperado'
}
