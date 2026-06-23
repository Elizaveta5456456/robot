import { Router } from 'express'
import {
  getAccounts,
  upsertAccount,
  removeAccount,
} from '../store.js'
import { config, isGoogleConfigured, isMicrosoftConfigured, isYandexConfigured, isBitrixWebhookConfigured } from '../config.js'
import { testBitrixConnection } from '../services/bitrix.js'

const router = Router()

router.get('/', async (_req, res) => {
  const accounts = await getAccounts()
  res.json({ accounts })
})

router.get('/status', async (_req, res) => {
  const accounts = await getAccounts()
  res.json({
    accounts,
    oauth: {
      gmail: isGoogleConfigured(),
      outlook: isMicrosoftConfigured(),
      yandex: isYandexConfigured(),
    },
    integrations: {
      bitrix24Webhook: isBitrixWebhookConfigured(),
    },
    serverUrl: `http://localhost:${config.port}`,
  })
})

router.post('/email/connect/:provider', async (req, res) => {
  const { provider } = req.params
  const { mock = false } = req.body || {}

  if (mock) {
    const demoEmails = {
      gmail: 'demo@gmail.com',
      outlook: 'demo@outlook.com',
      yandex: req.body?.email || 'demo@yandex.ru',
    }
    if (!demoEmails[provider]) {
      return res.status(400).json({ error: 'Неизвестный провайдер почты' })
    }
    const account = await upsertAccount({
      type: 'email',
      provider,
      connected: true,
      email: demoEmails[provider],
      mock: true,
    })
    return res.json({ account, mock: true, message: `${provider} подключён в демо-режиме` })
  }

  if (provider === 'gmail') {
    if (!isGoogleConfigured()) {
      return res.status(400).json({
        error:
          'Gmail OAuth не настроен. Добавьте GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в файл .env на сервере.',
      })
    }
    return res.json({ redirect: '/api/auth/gmail' })
  }

  if (provider === 'outlook') {
    if (!isMicrosoftConfigured()) {
      return res.status(400).json({
        error:
          'Outlook OAuth не настроен. Добавьте MICROSOFT_CLIENT_ID и MICROSOFT_CLIENT_SECRET в файл .env на сервере.',
      })
    }
    return res.json({ redirect: '/api/auth/outlook' })
  }

  if (provider === 'yandex') {
    if (!isYandexConfigured()) {
      return res.status(400).json({
        error:
          'Yandex OAuth не настроен. Добавьте YANDEX_CLIENT_ID и YANDEX_CLIENT_SECRET в файл .env',
      })
    }
    return res.json({ redirect: '/api/auth/yandex' })
  }

  res.status(400).json({ error: 'Неизвестный провайдер почты' })
})

router.post('/crm/connect/:provider', async (req, res) => {
  const { provider } = req.params
  const { webhookUrl, mock = false } = req.body || {}

  if (provider === 'bitrix24') {
    const webhook = webhookUrl || config.bitrix24.webhookUrl

    if (mock || !webhook) {
      const account = await upsertAccount({
        type: 'crm',
        provider: 'bitrix24',
        connected: true,
        webhookUrl: '',
        mock: true,
      })
      return res.json({ account, mock: true, message: 'Bitrix24 подключён в демо-режиме' })
    }

    try {
      await testBitrixConnection(webhook)
      const account = await upsertAccount({
        type: 'crm',
        provider: 'bitrix24',
        connected: true,
        webhookUrl: webhook,
        mock: false,
      })
      return res.json({ account, message: 'Bitrix24 успешно подключён' })
    } catch (err) {
      return res.status(400).json({ error: err.message })
    }
  }

  if (provider === 'amo' || provider === 'hubspot') {
    if (mock) {
      const account = await upsertAccount({
        type: 'crm',
        provider,
        connected: true,
        mock: true,
      })
      return res.json({ account, mock: true, message: `${provider} подключён в демо-режиме` })
    }
    return res.status(400).json({
      error: `${provider}: укажите webhook URL или используйте демо-режим.`,
    })
  }

  res.status(400).json({ error: 'Неизвестный CRM-провайдер' })
})

router.delete('/:type/:provider', async (req, res) => {
  const { type, provider } = req.params
  await removeAccount(type, provider)
  res.json({ success: true })
})

export default router
