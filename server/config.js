import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const config = {
  port: Number(process.env.PORT) || 3001,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  dataDir: path.join(__dirname, 'data'),
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS) || 30_000,

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:3001/api/auth/gmail/callback',
  },

  microsoft: {
    clientId: process.env.MICROSOFT_CLIENT_ID || '',
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET || '',
    tenantId: process.env.MICROSOFT_TENANT_ID || 'common',
    redirectUri:
      process.env.MICROSOFT_REDIRECT_URI ||
      'http://localhost:3001/api/auth/outlook/callback',
  },

  yandex: {
    clientId: process.env.YANDEX_CLIENT_ID || '',
    clientSecret: process.env.YANDEX_CLIENT_SECRET || '',
    redirectUri:
      process.env.YANDEX_REDIRECT_URI ||
      'http://localhost:3001/api/auth/yandex/callback',
  },

  bitrix24: {
    webhookUrl: process.env.BITRIX24_WEBHOOK_URL || '',
    clientId: process.env.BITRIX24_CLIENT_ID || '',
    clientSecret: process.env.BITRIX24_CLIENT_SECRET || '',
    domain: process.env.BITRIX24_DOMAIN || '',
    redirectUri:
      process.env.BITRIX24_REDIRECT_URI ||
      'http://localhost:3001/api/auth/bitrix24/callback',
  },

  amocrm: {
    subdomain: process.env.AMOCRM_SUBDOMAIN || '',
    clientId: process.env.AMOCRM_CLIENT_ID || '',
    clientSecret: process.env.AMOCRM_CLIENT_SECRET || '',
    redirectUri:
      process.env.AMOCRM_REDIRECT_URI ||
      'http://localhost:3001/api/auth/amocrm/callback',
  },

  hubspot: {
    clientId: process.env.HUBSPOT_CLIENT_ID || '',
    clientSecret: process.env.HUBSPOT_CLIENT_SECRET || '',
    redirectUri:
      process.env.HUBSPOT_REDIRECT_URI ||
      'http://localhost:3001/api/auth/hubspot/callback',
  },
}

export function isGoogleConfigured() {
  return Boolean(config.google.clientId && config.google.clientSecret)
}

export function isMicrosoftConfigured() {
  return Boolean(config.microsoft.clientId && config.microsoft.clientSecret)
}

export function isYandexConfigured() {
  return Boolean(config.yandex.clientId && config.yandex.clientSecret)
}

export function isBitrixWebhookConfigured() {
  return Boolean(config.bitrix24.webhookUrl)
}

export function isAmoConfigured() {
  return Boolean(config.amocrm.clientId && config.amocrm.clientSecret)
}

export function isHubspotConfigured() {
  return Boolean(config.hubspot.clientId && config.hubspot.clientSecret)
}
