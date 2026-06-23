<script setup>
import { EMAIL_PROVIDERS, CRM_PROVIDERS } from '../utils/constants.js'

const props = defineProps({
  notifications: { type: Array, default: () => [] },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'complete', 'remove'])

function sourceIcon(source, provider) {
  if (source === 'email') {
    return EMAIL_PROVIDERS.find((p) => p.id === provider)?.icon ?? '📧'
  }
  return CRM_PROVIDERS.find((p) => p.id === provider)?.icon ?? '🔗'
}

function typeLabel(type) {
  const labels = {
    lead: 'Заявка',
    deal: 'Сделка',
    message: 'Сообщение',
    task: 'Задача',
    reminder: 'Напоминание',
    contact: 'Контакт',
  }
  return labels[type] ?? type
}

function formatTime(iso) {
  const d = new Date(iso)
  return d.toLocaleString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
  })
}
</script>

<template>
  <Transition name="panel">
    <aside v-if="open" class="panel" role="dialog" aria-label="Список уведомлений">
      <header class="panel-header">
        <h2 class="heading-h6-medium">Уведомления</h2>
        <button class="close-btn" aria-label="Закрыть" @click="emit('close')">✕</button>
      </header>

      <div v-if="notifications.length === 0" class="empty">
        <span class="empty-icon">📭</span>
        <p>Нет уведомлений</p>
      </div>

      <ul v-else class="notification-list">
        <li
          v-for="item in notifications"
          :key="item.id"
          class="notification-item"
          :class="{
            unread: !item.read,
            completed: item.completed,
          }"
        >
          <div class="item-icon">{{ sourceIcon(item.source, item.provider) }}</div>
          <div class="item-content">
            <div class="item-meta">
              <span class="item-type">{{ typeLabel(item.type) }}</span>
              <span class="item-source">{{ item.source === 'email' ? 'Почта' : 'CRM' }}</span>
              <time class="item-time">{{ formatTime(item.createdAt) }}</time>
            </div>
            <h3 class="item-title">{{ item.title }}</h3>
            <p class="item-body">{{ item.body }}</p>
            <div v-if="!item.completed" class="item-actions">
              <button class="action-btn complete" @click="emit('complete', item.id)">
                ✓ Выполнено
              </button>
              <button class="action-btn dismiss" @click="emit('remove', item.id)">
                Удалить
              </button>
            </div>
            <span v-else class="completed-tag">Выполнено</span>
          </div>
        </li>
      </ul>
    </aside>
  </Transition>
  <Transition name="overlay">
    <div v-if="open" class="overlay" @click="emit('close')" />
  </Transition>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 200;
  backdrop-filter: blur(4px);
}

.panel {
  position: fixed;
  top: 0;
  right: 0;
  width: min(420px, 100vw);
  height: 100%;
  background: var(--neutral-900);
  border-left: 1px solid var(--border);
  z-index: 201;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--border);
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  color: var(--text-muted);
  font-size: 1.1rem;
  transition: background 0.2s, color 0.2s;
}

.close-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  color: var(--text-muted);
}

.empty-icon {
  font-size: 3rem;
}

.notification-list {
  list-style: none;
  overflow-y: auto;
  flex: 1;
  padding: 0.75rem;
}

.notification-item {
  display: flex;
  gap: 0.75rem;
  padding: 1rem;
  margin-bottom: 0.5rem;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid transparent;
  transition: border-color 0.2s, opacity 0.3s, transform 0.3s;
}

.notification-item.unread {
  border-color: var(--neutral-600);
  background: var(--neutral-800);
}

.notification-item.completed {
  opacity: 0.55;
}

.item-icon {
  font-size: 1.5rem;
  flex-shrink: 0;
}

.item-content {
  flex: 1;
  min-width: 0;
}

.item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
  font-family: var(--caption-caption-1-fontfamily);
  font-size: var(--caption-caption-1-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--caption-caption-1-lineheight);
  color: var(--text-muted);
}

.item-type {
  background: var(--neutral-800);
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
}

.item-title {
  font-family: var(--label-label-3-fontfamily);
  font-size: var(--label-label-3-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--label-label-3-lineheight);
  letter-spacing: var(--label-label-3-letterspacing);
  margin-bottom: 0.25rem;
}

.item-body {
  font-family: var(--body-body-4-fontfamily);
  font-size: var(--body-body-4-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--body-body-4-lineheight);
  color: var(--text-muted);
  margin-bottom: 0.75rem;
}

.item-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  padding: 0.4rem 0.75rem;
  border-radius: 8px;
  font-family: var(--label-label-3-fontfamily);
  font-size: var(--label-label-3-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--label-label-3-lineheight);
  transition: background 0.2s, transform 0.15s;
}

.action-btn:active {
  transform: scale(0.97);
}

.action-btn.complete {
  background: var(--green);
  color: #0f172a;
}

.action-btn.complete:hover {
  filter: brightness(1.1);
}

.action-btn.dismiss {
  background: var(--surface-hover);
  color: var(--text-muted);
}

.action-btn.dismiss:hover {
  color: var(--text);
}

.completed-tag {
  font-size: 0.75rem;
  color: var(--green);
  font-weight: 600;
}

.panel-enter-active,
.panel-leave-active {
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.panel-enter-from,
.panel-leave-to {
  transform: translateX(100%);
}

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity 0.3s ease;
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}
</style>
