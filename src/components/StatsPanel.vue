<script setup>
import AppIcon from './AppIcon.vue'

defineProps({
  open: { type: Boolean, default: false },
  stats: { type: Object, required: true },
})

defineEmits(['close'])
</script>

<template>
  <Transition name="modal">
    <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
      <div class="modal" role="dialog" aria-label="Статистика задач">
        <header class="modal-header">
          <h2 class="panel-title heading-h6-medium">
            <AppIcon src="/icons/Stat.svg" alt="" />
            Статистика
          </h2>
          <button class="close-btn" aria-label="Закрыть" @click="$emit('close')">✕</button>
        </header>

        <div class="stats-grid">
          <div class="stat-card total">
            <span class="stat-value">{{ stats.total }}</span>
            <span class="stat-label">Всего уведомлений</span>
          </div>
          <div class="stat-card pending">
            <span class="stat-value">{{ stats.pending }}</span>
            <span class="stat-label">Невыполнено</span>
          </div>
          <div class="stat-card completed">
            <span class="stat-value">{{ stats.completed }}</span>
            <span class="stat-label">Выполнено</span>
          </div>
          <div class="stat-card unread">
            <span class="stat-value">{{ stats.unread }}</span>
            <span class="stat-label">Непрочитано</span>
          </div>
          <div class="stat-card email">
            <span class="stat-value">{{ stats.fromEmail }}</span>
            <span class="stat-label">Из почты</span>
          </div>
          <div class="stat-card crm">
            <span class="stat-value">{{ stats.fromCrm }}</span>
            <span class="stat-label">Из CRM</span>
          </div>
        </div>

        <div class="progress-section">
          <div class="progress-header">
            <span>Прогресс выполнения</span>
            <span class="progress-percent">
              {{ stats.total ? Math.round((stats.completed / stats.total) * 100) : 0 }}%
            </span>
          </div>
          <div class="progress-bar">
            <div
              class="progress-fill"
              :style="{
                width: stats.total ? `${(stats.completed / stats.total) * 100}%` : '0%',
              }"
            />
          </div>
        </div>

        <div class="legend">
          <div class="legend-item"><span class="dot green" /> Все выполнено</div>
          <div class="legend-item"><span class="dot yellow" /> 1–6 задач</div>
          <div class="legend-item"><span class="dot red" /> 7+ задач</div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(6px);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.modal {
  width: min(480px, 100%);
  background: var(--neutral-900);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding-bottom: 1.5rem;
  box-shadow: var(--shadow);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--border);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  color: var(--text-muted);
}

.close-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
  padding: 1.25rem 1.5rem;
}

.stat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 0.5rem;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1;
}

.stat-label {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
  margin-top: 0.35rem;
}

.stat-card.pending .stat-value {
  color: var(--yellow);
}

.stat-card.completed .stat-value {
  color: var(--green);
}

.stat-card.unread .stat-value {
  color: var(--accent);
}

.progress-section {
  padding: 0 1.5rem 1rem;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  margin-bottom: 0.5rem;
  color: var(--text-muted);
}

.progress-percent {
  font-weight: 700;
  color: var(--green);
}

.progress-bar {
  height: 8px;
  background: var(--surface);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--green), #4ade80);
  border-radius: 4px;
  transition: width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 0 1.5rem;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot.green {
  background: var(--green);
}

.dot.yellow {
  background: var(--yellow);
}

.dot.red {
  background: var(--red);
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
