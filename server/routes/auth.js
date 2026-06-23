import { Router } from 'express'
import crypto from 'crypto'
import { config, isGoogleConfigured, isMicrosoftConfigured } from '../config.js'
import { upsertAccount, removeAccount, getAccounts } from '../store.js'
import {
  getGmailAuthUrl,
  exchangeGmailCode,
  fetchGmailProfile,
} from '../services/gmail.js'
import { testBitrixConnection } from '../services/bitrix.js'

const router = Router()
const oauthStates = new Map()

function createState(type, provider) {
  const state = crypto.randomBytes(16).toString('hex')
  oauthStates.set(state, { type, provider, createdAt: Date.now() })
  return state
}

function consumeState(state) {
  const data = oauthStates.get(state)
  if (!data) return null
  oauthStates.delete(state)
  if (Date.now() - data.createdAt > 600_000) return null
  return data
}

router.get('/gmail', (req, res) => {
  if (!isGoogleConfigured()) {
    return res.status(400).json({
      error: 'Google OAuth не настроен. Укажите GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в .env',
    })
  }
  const state = createState('email', 'gmail')
  res.redirect(getGmailAuthUrl(state))
})

router.get('/gmail/callback', async (req, res) => {
  const { code, state, error } = req.query
  if (error) {
    return res.redirect(`${config.frontendUrl}?auth_error=${encodeURIComponent(error)}`)
  }

  const stateData = consumeState(state)
  if (!stateData || !code) {
    return res.redirect(`${config.frontendUrl}?auth_error=invalid_state`)
  }

  try {
    const tokens = await exchangeGmailCode(code)
    const profile = await fetchGmailProfile(tokens.access_token)

    await upsertAccount({
      type: 'email',
      provider: 'gmail',
      connected: true,
      email: profile.emailAddress,
      mock: false,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + tokens.expires_in * 1000,
      },
    })

    res.redirect(`${config.frontendUrl}?auth_success=gmail`)
  } catch (err) {
    console.error('[Gmail callback]', err)
    res.redirect(`${config.frontendUrl}?auth_error=${encodeURIComponent(err.message)}`)
  }
})

router.get('/outlook', (req, res) => {
  if (!isMicrosoftConfigured()) {
    return res.status(400).json({
      error: 'Microsoft OAuth не настроен. Укажите MICROSOFT_CLIENT_ID и MICROSOFT_CLIENT_SECRET в .env',
    })
  }
  const state = createState('email', 'outlook')
  const params = new URLSearchParams({
    client_id: config.microsoft.clientId,
    redirect_uri: config.microsoft.redirectUri,
    response_type: 'code',
    scope: 'Mail.Read User.Read offline_access',
    state,
  })
  res.redirect(`https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`)
})

router.get('/outlook/callback', async (req, res) => {
  const { code, state, error } = req.query
  if (error) {
    return res.redirect(`${config.frontendUrl}?auth_error=${encodeURIComponent(error)}`)
  }

  const stateData = consumeState(state)
  if (!stateData || !code) {
    return res.redirect(`${config.frontendUrl}?auth_error=invalid_state`)
  }

  try {
    const tokenRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.microsoft.clientId,
        client_secret: config.microsoft.clientSecret,
        redirect_uri: config.microsoft.redirectUri,
        grant_type: 'authorization_code',
      }),
    })
    if (!tokenRes.ok) throw new Error(await tokenRes.text())
    const tokens = await tokenRes.json()

    const profileRes = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })
    const profile = profileRes.ok ? await profileRes.json() : {}

    await upsertAccount({
      type: 'email',
      provider: 'outlook',
      connected: true,
      email: profile.mail || profile.userPrincipalName,
      mock: false,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + tokens.expires_in * 1000,
      },
    })

    res.redirect(`${config.frontendUrl}?auth_success=outlook`)
  } catch (err) {
    console.error('[Outlook callback]', err)
    res.redirect(`${config.frontendUrl}?auth_error=${encodeURIComponent(err.message)}`)
  }
})

export default router
