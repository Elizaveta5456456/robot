<script setup>
import { ref } from 'vue'
import { useCarController } from './composables/useCarController.js'
import { useNotifications } from './composables/useNotifications.js'
import DesktopBackground from './components/DesktopBackground.vue'
import CarIndicator from './components/CarIndicator.vue'
import DesktopNotificationBubble from './components/DesktopNotificationBubble.vue'
import NotificationPanel from './components/NotificationPanel.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import StatsPanel from './components/StatsPanel.vue'
import AppIcon from './components/AppIcon.vue'

const carMissionTarget = ref(null)
const carVisible = ref(false)
const hasPendingPickups = ref(false)

const carController = useCarController(carVisible, carMissionTarget, hasPendingPickups)
const {
  carPositionStyle,
  isMoving,
  isOnMission,
  isDragging,
  isSlingshot,
  startCarDrag,
  moveCarDrag,
  endCarDrag,
} = carController

const {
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
  desktopBubbles,
  accounts,
  accountLoading,
  accountMessage,
  isAccountConnected,
  togglePanel,
  completeTask,
  removeNotification,
  updateSettings,
  refreshAccounts,
  updateBubblePosition,
  handleConnectEmail,
  handleConnectCrm,
  handleDisconnect,
} = useNotifications(carController, carVisible, carMissionTarget, hasPendingPickups)
</script>

<template>
  <DesktopBackground>
    <nav class="toolbar" aria-label="Панель управления">
      <button class="tool-btn" title="Уведомления" @click="togglePanel">
        <AppIcon src="/icons/Notify.svg" alt="Уведомления" />
        <span v-if="pendingCount > 0" class="tool-badge">{{ pendingCount }}</span>
      </button>
      <button class="tool-btn" title="Статистика" @click="statsOpen = true">
        <AppIcon src="/icons/Stat.svg" alt="Статистика" />
      </button>
      <button class="tool-btn" title="Настройки" @click="settingsOpen = true">
        <AppIcon src="/icons/Settings.svg" alt="Настройки" />
      </button>
    </nav>

    <DesktopNotificationBubble
      v-for="bubble in desktopBubbles"
      :key="bubble.id"
      :bubble-id="bubble.id"
      :notification="bubble.notification"
      :x="bubble.x"
      :y="bubble.y"
      :collecting="bubble.collecting"
      @move="({ id, x, y }) => updateBubblePosition(id, x, y)"
      @remove="removeNotification"
    />

    <CarIndicator
      :visible="carVisible"
      :scale="carScale"
      :color="carColor"
      :status="carStatus"
      :has-alert="hasNewAlert"
      :carried-count="carriedCount"
      :car-model="settings.carModel"
      :car-position-style="carPositionStyle"
      :is-moving="isMoving"
      :is-on-mission="isOnMission"
      :is-dragging="isDragging"
      :is-slingshot="isSlingshot"
      :on-drag-start="startCarDrag"
      :on-drag-move="moveCarDrag"
      :on-drag-end="endCarDrag"
      @click="togglePanel"
    />

    <NotificationPanel
      :open="panelOpen"
      :notifications="notifications"
      @close="panelOpen = false"
      @complete="completeTask"
      @remove="removeNotification"
    />

    <SettingsPanel
      :open="settingsOpen"
      :settings="settings"
      :accounts="accounts"
      :account-loading="accountLoading"
      :account-message="accountMessage"
      :is-account-connected="isAccountConnected"
      @close="settingsOpen = false"
      @save="updateSettings"
      @refresh="refreshAccounts"
      @connect-email="handleConnectEmail"
      @connect-crm="handleConnectCrm"
      @disconnect="handleDisconnect"
    />

    <StatsPanel :open="statsOpen" :stats="stats" @close="statsOpen = false" />
  </DesktopBackground>
</template>

<style scoped>
.toolbar {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  z-index: 200;
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.tool-btn {
  position: relative;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tool-badge {
  position: absolute;
  top: 0;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: var(--red);
  color: var(--neutral-50);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--caption-caption-1-fontfamily);
  font-size: var(--caption-caption-1-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--caption-caption-1-lineheight);
}

@media (max-width: 768px) {
  .toolbar {
    top: auto;
    bottom: 1rem;
    left: 50%;
    right: auto;
    transform: translateX(-50%);
  }
}
</style>
