export interface Branding {
  organization_name: string | null
  dashboard_message: string
  has_custom_logo: boolean
  has_dark_logo: boolean
  logo_surface: 'auto' | 'none' | 'light'
  logo_is_dark: boolean
  contact_phone: string | null
  contact_email: string | null
}

export interface OrganizationUpdate {
  organization_name?: string | null
  dashboard_message?: string | null
  contact_phone?: string | null
  contact_email?: string | null
  logo_surface?: 'auto' | 'none' | 'light'
}

export interface PublicBranding {
  organization_name: string | null
  has_custom_logo: boolean
  contact_phone: string | null
  contact_email: string | null
}

export interface EmailSettings {
  smtp_enabled: boolean
  smtp_host: string | null
  smtp_port: number | null
  smtp_user: string | null
  smtp_password_set: boolean
  smtp_tls: boolean
  email_from: string | null
  email_from_name: string | null
}

export interface EmailSettingsUpdate {
  smtp_enabled: boolean
  smtp_host?: string | null
  smtp_port?: number | null
  smtp_user?: string | null
  smtp_password?: string | null
  clear_smtp_password?: boolean
  smtp_tls?: boolean
  email_from?: string | null
  email_from_name?: string | null
}

export type EmailTemplateKind = 'credentials' | 'certificate_issued' | 'certificate_expired'

export interface EmailTemplate {
  kind: EmailTemplateKind
  subject: string
  body_html: string
  is_custom: boolean
}

export interface EmailTemplateUpdate {
  subject: string
  body_html: string
  is_enabled: boolean
}

export interface EmailTemplatesList {
  items: EmailTemplate[]
  placeholders: Record<string, string>
}

export const EMAIL_TEMPLATE_KINDS: EmailTemplateKind[] = [
  'credentials',
  'certificate_issued',
  'certificate_expired',
]

export const EMAIL_TEMPLATE_LABELS: Record<EmailTemplateKind, string> = {
  credentials: 'Credenciales de acceso',
  certificate_issued: 'Certificado emitido',
  certificate_expired: 'Certificado expirado',
}

export interface PaymentsSettings {
  mercadopago_enabled: boolean
  mercadopago_marketplace_user_id: string | null
  is_default_tenant: boolean
  connected: boolean
  seller_user_id: string | null
  seller_token_expires_at: string | null
  live_mode: boolean | null
  oauth_configured: boolean
  commission_percent: number
  commission_fixed: string
  currency: string
}

export interface PaymentsSettingsUpdate {
  mercadopago_enabled?: boolean
  mercadopago_marketplace_user_id?: string | null
}

export interface SectionPermission {
  editable: boolean
  expires_at: string | null
}

export interface ConfigurationPermissions {
  role: 'superuser' | 'admin'
  sections: {
    organization: SectionPermission
    payments: SectionPermission
  }
}