export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || res.statusText)
  return data
}

export async function getHealth() {
  return request('/health')
}

export async function getAccountStatus() {
  return request('/accounts/status')
}

export async function getAccounts() {
  return request('/accounts')
}

export async function connectEmail(provider, { mock = false } = {}) {
  return request(`/accounts/email/connect/${provider}`, {
    method: 'POST',
    body: JSON.stringify({ mock }),
  })
}

export async function connectCrm(provider, { webhookUrl = '', mock = false } = {}) {
  return request(`/accounts/crm/connect/${provider}`, {
    method: 'POST',
    body: JSON.stringify({ webhookUrl, mock }),
  })
}

export async function disconnectAccount(type, provider) {
  return request(`/accounts/${type}/${provider}`, { method: 'DELETE' })
}

export async function triggerDemoNotification() {
  return request('/notifications/demo', { method: 'POST' })
}

export function getOAuthUrl(provider) {
  return `${BACKEND_URL}/api/auth/${provider}`
}

export function createNotificationStream(onNotification, onError) {
  const source = new EventSource('/api/notifications/stream')

  source.addEventListener('notification', (event) => {
    try {
      onNotification(JSON.parse(event.data))
    } catch {}
  })

  source.onerror = () => {
    onError?.()
  }

  return () => source.close()
}
