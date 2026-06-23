import { Router } from 'express'
import { addClient, removeClient, broadcastNotification } from '../services/notifier.js'
import { handleBitrixWebhook } from '../services/bitrix.js'

const router = Router()

router.get('/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write(': connected\n\n')
  addClient(res)

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n')
  }, 25_000)

  req.on('close', () => {
    clearInterval(heartbeat)
    removeClient(res)
  })
})

router.post('/demo', (_req, res) => {
  const sources = [
    { source: 'email', provider: 'gmail', type: 'message', title: 'Новое письмо', body: 'Тестовое уведомление с сервера' },
    { source: 'crm', provider: 'bitrix24', type: 'deal', title: 'Обновление CRM', body: 'Тестовое событие Bitrix24' },
  ]
  const template = sources[Math.floor(Math.random() * sources.length)]
  const notification = {
    id: crypto.randomUUID(),
    ...template,
    createdAt: new Date().toISOString(),
    read: false,
    completed: false,
  }
  broadcastNotification(notification)
  res.json(notification)
})

router.post('/webhooks/bitrix', async (req, res) => {
  try {
    await handleBitrixWebhook(req.body)
    res.json({ success: true })
  } catch (err) {
    console.error('[Bitrix webhook]', err)
    res.status(500).json({ error: err.message })
  }
})

export default router
