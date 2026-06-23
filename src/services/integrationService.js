import { createNotificationStream, getHealth } from './apiService.js'

const DEMO_NOTIFICATIONS = [
  {
    source: 'email',
    provider: 'gmail',
    title: 'Новая заявка с сайта',
    body: 'Клиент оставил заявку на консультацию. Требуется обратный звонок.',
    type: 'lead',
  },
  {
    source: 'crm',
    provider: 'bitrix24',
    title: 'Сделка «Поставка оборудования»',
    body: 'Статус изменён на «Ожидает ответа». Срок: сегодня до 18:00.',
    type: 'deal',
  },
  {
    source: 'email',
    provider: 'gmail',
    title: 'Re: Коммерческое предложение',
    body: 'Получен ответ от клиента. Нужно подготовить обновлённое КП.',
    type: 'message',
  },
  {
    source: 'crm',
    provider: 'bitrix24',
    title: 'Задача: Подготовить отчёт',
    body: 'Еженедельный отчёт по продажам. Приоритет: высокий.',
    type: 'task',
  },
]

let demoIndex = 0

function randomDelay(min, max) {
  return min + Math.random() * (max - min)
}

export function createIntegrationService(settings, onNotification) {
  let timers = []
  let running = false
  let closeStream = null
  let reconnectTimer = null

  function emitDemoNotification() {
    const template = DEMO_NOTIFICATIONS[demoIndex % DEMO_NOTIFICATIONS.length]
    demoIndex += 1
    onNotification({
      id: crypto.randomUUID(),
      ...template,
      createdAt: new Date().toISOString(),
      read: false,
      completed: false,
    })
  }

  function startDemoPolling() {
    const scheduleNext = () => {
      const timer = setTimeout(() => {
        if (!running) return
        emitDemoNotification()
        scheduleNext()
      }, randomDelay(8000, 20000))
      timers.push(timer)
    }
    scheduleNext()

    const initial = setTimeout(() => {
      if (running) emitDemoNotification()
    }, 3000)
    timers.push(initial)
  }

  async function startBackendStream() {
    try {
      await getHealth()
    } catch {
      console.warn('[Robot Car] Backend недоступен, используется локальный режим')
      if (settings.demoMode) startDemoPolling()
      return
    }

    closeStream = createNotificationStream(
      (notification) => onNotification(notification),
      () => {
        if (!running) return
        reconnectTimer = setTimeout(startBackendStream, 5000)
      }
    )
  }

  function start() {
    if (running) return
    running = true
    timers = []

    if (settings.demoMode) {
      startDemoPolling()
    }
    startBackendStream()
  }

  function stop() {
    running = false
    timers.forEach(clearTimeout)
    timers.forEach(clearInterval)
    timers = []
    closeStream?.()
    closeStream = null
    if (reconnectTimer) clearTimeout(reconnectTimer)
  }

  function restart(newSettings) {
    stop()
    Object.assign(settings, newSettings)
    start()
  }

  return { start, stop, restart, emitDemoNotification }
}

export function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  } catch {}
}
