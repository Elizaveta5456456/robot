import { getAccount, isProcessed, markProcessed } from '../store.js'
import { broadcastNotification } from './notifier.js'

export async function testBitrixConnection(webhookUrl) {
  const url = webhookUrl.replace(/\/$/, '') + '/profile.json'
  const res = await fetch(url)
  if (!res.ok) throw new Error('Не удалось подключиться к Bitrix24')
  return res.json()
}

export async function pollBitrix() {
  const account = await getAccount('crm', 'bitrix24')
  if (!account?.connected || !account.webhookUrl) return

  if (account.mock) {
    if (Math.random() > 0.65) {
      await emitBitrixNotification('Демо-сделка', 'Обновление статуса сделки в Bitrix24')
    }
    return
  }

  try {
    const base = account.webhookUrl.replace(/\/$/, '')
    const res = await fetch(`${base}/crm.deal.list?filter[STAGE_SEMANTIC_ID]=P&select[]=ID&select[]=TITLE&select[]=STAGE_ID`)
    if (!res.ok) return

    const data = await res.json()
    const deals = data.result || []

    for (const deal of deals.slice(0, 3)) {
      const procId = `bitrix-deal-${deal.ID}`
      if (await isProcessed(procId)) continue
      await markProcessed(procId)
      await emitBitrixNotification(deal.TITLE || `Сделка #${deal.ID}`, `Статус: ${deal.STAGE_ID || 'в работе'}`, deal.ID)
    }
  } catch (err) {
    console.error('[Bitrix poll]', err.message)
  }
}

export async function handleBitrixWebhook(body) {
  const event = body.event || body.EVENT || 'ONCRMDEALUPDATE'
  const data = body.data || body.DATA || body

  const procId = `bitrix-webhook-${event}-${JSON.stringify(data).slice(0, 100)}-${Date.now()}`
  if (await isProcessed(procId)) return
  await markProcessed(procId)

  await emitBitrixNotification(
    `Событие Bitrix24: ${event}`,
    typeof data === 'object' ? JSON.stringify(data).slice(0, 200) : String(data)
  )
}

async function emitBitrixNotification(title, body, dealId) {
  broadcastNotification({
    id: crypto.randomUUID(),
    source: 'crm',
    provider: 'bitrix24',
    title,
    body,
    type: 'deal',
    externalId: dealId ? String(dealId) : undefined,
    createdAt: new Date().toISOString(),
    read: false,
    completed: false,
  })
}
