import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  loadSettings,
  saveSettings,
  getCarStatus,
  getCarScale,
  getStatusColor,
} from '../utils/constants.js'
import {
  createIntegrationService,
  playNotificationSound,
} from '../services/integrationService.js'
import {
  getAccountStatus,
  connectEmail,
  connectCrm,
  disconnectAccount,
  triggerDemoNotification,
} from '../services/apiService.js'
import {
  randomPickupPosition,
  sleep,
} from './useCarController.js'

export function useNotifications(carController, carVisible, carMissionTarget, hasPendingPickups) {
  const settings = ref(loadSettings())
  const notifications = ref([])
  const desktopBubbles = ref([])
  const panelOpen = ref(false)
  const settingsOpen = ref(false)
  const statsOpen = ref(false)
  const hasNewAlert = ref(false)
  const accounts = ref([])
  const oauthAvailable = ref({ gmail: false, outlook: false })
  const backendOnline = ref(false)
  const accountLoading = ref(null)
  const accountMessage = ref('')

  let integrationService = null
  let pickupLoopRunning = false

  const carriedCount = computed(
    () => notifications.value.filter((n) => n.pickedUp && !n.completed).length
  )

  const pendingTasks = computed(() =>
    notifications.value.filter((n) => !n.completed)
  )

  const pendingCount = computed(() => pendingTasks.value.length)

  const carStatus = computed(() => getCarStatus(carriedCount.value))

  const carScale = computed(() => getCarScale(carriedCount.value))

  const carColor = computed(() =>
    getStatusColor(carStatus.value, settings.value.customColor)
  )

  const stats = computed(() => ({
    total: notifications.value.length,
    pending: pendingCount.value,
    completed: notifications.value.filter((n) => n.completed).length,
    unread: notifications.value.filter((n) => !n.read).length,
    fromEmail: notifications.value.filter((n) => n.source === 'email').length,
    fromCrm: notifications.value.filter((n) => n.source === 'crm').length,
  }))

  function isAccountConnected(type, provider) {
    return accounts.value.some(
      (a) => a.type === type && a.provider === provider && a.connected
    )
  }

  function findNearestBubble(bubbles) {
    if (!bubbles.length || !carController?.getPosition) return null
    const car = carController.getPosition()
    return bubbles.reduce((nearest, bubble) => {
      const dist = Math.hypot(bubble.x - car.x, bubble.y - car.y)
      if (!nearest || dist < nearest.dist) return { bubble, dist }
      return nearest
    }, null)?.bubble
  }

  async function collectBubble(bubbleId) {
    const bubble = desktopBubbles.value.find((b) => b.id === bubbleId)
    if (!bubble || bubble.collecting) return

    bubble.collecting = true
    hasNewAlert.value = true
    await sleep(650)

    const item = notifications.value.find((n) => n.id === bubbleId)
    if (item) {
      item.pickedUp = true
      item.read = true
    }

    desktopBubbles.value = desktopBubbles.value.filter((b) => b.id !== bubbleId)
    hasNewAlert.value = false
  }

  async function runPickupLoop() {
    if (pickupLoopRunning) return
    pickupLoopRunning = true

    try {
      while (true) {
        if (
          carController?.isDragging?.value ||
          carController?.isSlingshot?.value
        ) {
          await sleep(80)
          continue
        }

        const available = desktopBubbles.value.filter((b) => !b.collecting)
        if (!available.length) break

        const target = findNearestBubble(available)
        if (!target) break

        carMissionTarget.value = {
          x: target.x,
          y: target.y,
          bubbleId: target.id,
        }

        if (carController?.waitForArrival) {
          await carController.waitForArrival()
        } else {
          await sleep(1200)
        }

        await collectBubble(target.id)
      }
    } finally {
      carMissionTarget.value = null
      pickupLoopRunning = false
    }
  }

  function spawnDesktopBubble(notification) {
    const pos = randomPickupPosition(desktopBubbles.value)
    desktopBubbles.value.push({
      id: notification.id,
      notification,
      x: pos.x,
      y: pos.y,
      collecting: false,
    })
    carVisible.value = true
    runPickupLoop()
  }

  function updateBubblePosition(bubbleId, x, y) {
    const bubble = desktopBubbles.value.find((b) => b.id === bubbleId)
    if (!bubble || bubble.collecting) return

    bubble.x = x
    bubble.y = y

    if (
      carMissionTarget.value?.bubbleId === bubbleId &&
      !carController?.isDragging?.value
    ) {
      carMissionTarget.value = {
        ...carMissionTarget.value,
        x,
        y,
      }
    }
  }

  function handleNewNotification(notification) {
    if (notifications.value.some((n) => n.id === notification.id)) return

    notifications.value.unshift({
      ...notification,
      pickedUp: false,
      read: false,
      completed: false,
    })

    if (settings.value.soundEnabled) {
      playNotificationSound()
    }

    spawnDesktopBubble(notification)
  }

  function completeTask(id) {
    const item = notifications.value.find((n) => n.id === id)
    if (item) {
      item.completed = true
      item.read = true
    }
  }

  function removeNotification(id) {
    notifications.value = notifications.value.filter((n) => n.id !== id)
    desktopBubbles.value = desktopBubbles.value.filter((b) => b.id !== id)
    if (carMissionTarget.value?.bubbleId === id) {
      carMissionTarget.value = null
      runPickupLoop()
    }
  }

  function togglePanel() {
    panelOpen.value = !panelOpen.value
    if (panelOpen.value) {
      notifications.value.forEach((n) => {
        if (!n.completed) n.read = true
      })
      hasNewAlert.value = false
    }
  }

  function updateSettings(newSettings) {
    settings.value = { ...settings.value, ...newSettings }
    saveSettings(settings.value)
    integrationService?.restart(settings.value)
  }

  async function refreshAccounts() {
    try {
      const status = await getAccountStatus()
      accounts.value = status.accounts || []
      oauthAvailable.value = status.oauth || {}
      backendOnline.value = true
    } catch {
      backendOnline.value = false
      accounts.value = []
    }
  }

  async function handleConnectEmail(provider, mode = 'real') {
    accountLoading.value = `email-${provider}`
    accountMessage.value = ''
    try {
      const result = await connectEmail(provider, { mock: mode === 'demo' })
      if (result.redirect) {
        window.location.href = `${import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'}${result.redirect}`
        return
      }
      accountMessage.value = result.message || 'Подключено'
      await refreshAccounts()
      integrationService?.restart(settings.value)
    } catch (err) {
      accountMessage.value = err.message
    } finally {
      accountLoading.value = null
    }
  }

  async function handleConnectCrm(provider, webhookUrl = '', mode = 'real') {
    accountLoading.value = `crm-${provider}`
    accountMessage.value = ''
    try {
      const result = await connectCrm(provider, {
        webhookUrl,
        mock: mode === 'demo',
      })
      accountMessage.value = result.message || 'Подключено'
      await refreshAccounts()
      integrationService?.restart(settings.value)
    } catch (err) {
      accountMessage.value = err.message
    } finally {
      accountLoading.value = null
    }
  }

  async function handleDisconnect(type, provider) {
    accountLoading.value = `${type}-${provider}`
    try {
      await disconnectAccount(type, provider)
      await refreshAccounts()
      integrationService?.restart(settings.value)
      accountMessage.value = 'Отключено'
    } catch (err) {
      accountMessage.value = err.message
    } finally {
      accountLoading.value = null
    }
  }

  async function addDemoNotification() {
    if (backendOnline.value) {
      try {
        const n = await triggerDemoNotification()
        handleNewNotification(n)
        return
      } catch {}
    }
    integrationService?.emitDemoNotification()
  }

  function initIntegration() {
    integrationService = createIntegrationService(
      settings.value,
      handleNewNotification
    )
    integrationService.start()

    setTimeout(() => {
      carVisible.value = true
    }, 800)
  }

  function handleAuthCallback() {
    const params = new URLSearchParams(window.location.search)
    const success = params.get('auth_success')
    const error = params.get('auth_error')
    if (success) {
      accountMessage.value = `${success} успешно подключён`
      refreshAccounts()
      window.history.replaceState({}, '', window.location.pathname)
    }
    if (error) {
      accountMessage.value = `Ошибка авторизации: ${error}`
      window.history.replaceState({}, '', window.location.pathname)
    }
  }

  watch(carriedCount, (count) => {
    if (count > 0 || desktopBubbles.value.length > 0) {
      carVisible.value = true
    }
  })

  watch(
    () => desktopBubbles.value.some((b) => !b.collecting),
    (pending) => {
      if (hasPendingPickups) hasPendingPickups.value = pending
    },
    { immediate: true }
  )

  watch(
    () => carController.isSlingshot?.value,
    (slingshot, wasSlingshot) => {
      if (wasSlingshot && !slingshot) runPickupLoop()
    }
  )

  watch(
    () => carController.isDragging?.value,
    (dragging, wasDragging) => {
      if (wasDragging && !dragging) runPickupLoop()
    }
  )

  onMounted(() => {
    handleAuthCallback()
    refreshAccounts()
    initIntegration()
  })

  onUnmounted(() => {
    integrationService?.stop()
  })

  return {
    settings,
    notifications,
    pendingCount,
    carriedCount,
    carStatus,
    carScale,
    carColor,
    stats,
    panelOpen,
    settingsOpen,
    statsOpen,
    hasNewAlert,
    carVisible,
    desktopBubbles,
    accounts,
    accountLoading,
    accountMessage,
    isAccountConnected,
    togglePanel,
    completeTask,
    removeNotification,
    updateSettings,
    addDemoNotification,
    refreshAccounts,
    updateBubblePosition,
    handleConnectEmail,
    handleConnectCrm,
    handleDisconnect,
  }
}
