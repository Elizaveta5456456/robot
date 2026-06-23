import { config, isGoogleConfigured } from '../config.js'
import { getAccount, isProcessed, markProcessed } from '../store.js'
import { broadcastNotification } from './notifier.js'

const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
]

export function getGmailAuthUrl(state) {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: 'code',
    scope: GMAIL_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`
}

export async function exchangeGmailCode(code) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: config.google.redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  if (!res.ok) throw new Error(`Gmail token exchange failed: ${await res.text()}`)
  return res.json()
}

export async function refreshGmailToken(refreshToken) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      grant_type: 'refresh_token',
    }),
  })
  if (!res.ok) throw new Error(`Gmail token refresh failed: ${await res.text()}`)
  return res.json()
}

async function getValidAccessToken(account) {
  if (!account.tokens) return null
  const expiresAt = account.tokens.expires_at || 0
  if (Date.now() < expiresAt - 60_000) return account.tokens.access_token

  if (!account.tokens.refresh_token) return account.tokens.access_token

  const refreshed = await refreshGmailToken(account.tokens.refresh_token)
  account.tokens = {
    ...account.tokens,
    access_token: refreshed.access_token,
    expires_at: Date.now() + refreshed.expires_in * 1000,
  }
  return account.tokens.access_token
}

export async function fetchGmailProfile(accessToken) {
  const res = await fetch('https://www.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Gmail profile failed: ${await res.text()}`)
  return res.json()
}

export async function pollGmail() {
  const account = await getAccount('email', 'gmail')
  if (!account?.connected) return

  if (!isGoogleConfigured() && account.mock) {
    if (Math.random() > 0.7) {
      await emitGmailNotification('demo@gmail.com', 'mock-' + Date.now())
    }
    return
  }

  try {
    const accessToken = await getValidAccessToken(account)
    if (!accessToken) return

    const res = await fetch(
      'https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=5&q=is:unread',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    if (!res.ok) return

    const { messages = [] } = await res.json()
    for (const msg of messages) {
      if (await isProcessed(`gmail-${msg.id}`)) continue

      const detailRes = await fetch(
        `https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
      if (!detailRes.ok) continue

      const detail = await detailRes.json()
      const headers = detail.payload?.headers || []
      const subject = headers.find((h) => h.name === 'Subject')?.value || 'Новое письмо'
      const from = headers.find((h) => h.name === 'From')?.value || 'Gmail'

      await emitGmailNotification(from, subject, msg.id)
    }
  } catch (err) {
    console.error('[Gmail poll]', err.message)
  }
}

async function emitGmailNotification(from, subject, msgId) {
  const id = msgId ? `gmail-${msgId}` : crypto.randomUUID()
  if (await isProcessed(id)) return
  await markProcessed(id)

  broadcastNotification({
    id: crypto.randomUUID(),
    source: 'email',
    provider: 'gmail',
    title: subject,
    body: `От: ${from}`,
    type: 'message',
    createdAt: new Date().toISOString(),
    read: false,
    completed: false,
  })
}
