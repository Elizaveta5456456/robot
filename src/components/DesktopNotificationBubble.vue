<script setup>
const props = defineProps({
  bubbleId: { type: String, required: true },
  notification: { type: Object, required: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  collecting: { type: Boolean, default: false },
})

const emit = defineEmits(['move', 'remove'])

let dragging = false
let dragOffsetX = 0
let dragOffsetY = 0
let moved = false

function sourceIcon(source) {
  return source === 'email' ? '📧' : '🔗'
}

function onPointerDown(e) {
  if (props.collecting || e.button !== 0) return
  if (e.target.closest('.dismiss-btn')) return
  dragging = true
  moved = false
  dragOffsetX = e.clientX - props.x
  dragOffsetY = e.clientY - props.y
  e.currentTarget.setPointerCapture(e.pointerId)
}

function onPointerMove(e) {
  if (!dragging || props.collecting) return
  moved = true
  emit('move', {
    id: props.bubbleId,
    x: e.clientX - dragOffsetX,
    y: e.clientY - dragOffsetY,
  })
}

function onPointerUp(e) {
  if (!dragging) return
  dragging = false
  e.currentTarget.releasePointerCapture(e.pointerId)
}
</script>

<template>
  <div
    class="desktop-notification"
    :class="{ collecting, dragging: dragging && moved }"
    :style="{ left: `${x}px`, top: `${y}px` }"
    role="status"
    aria-live="polite"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div class="notification-card">
      <button
        class="dismiss-btn"
        type="button"
        aria-label="Удалить уведомление"
        @click.stop="emit('remove', bubbleId)"
        @pointerdown.stop
      >
        ✕
      </button>
      <span class="icon">{{ sourceIcon(notification.source) }}</span>
      <div class="content">
        <p class="title">{{ notification.title }}</p>
        <p class="body">{{ notification.body }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.desktop-notification {
  position: fixed;
  z-index: 90;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  animation: pop-in 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.desktop-notification.dragging {
  cursor: grabbing;
  z-index: 95;
}

.desktop-notification.collecting {
  pointer-events: none;
  cursor: default;
  animation: collect-shrink 0.65s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

.notification-card {
  position: relative;
  display: flex;
  gap: 0.65rem;
  align-items: flex-start;
  max-width: 260px;
  padding: 0.75rem 0.9rem;
  padding-top: 1.35rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.desktop-notification.dragging .notification-card {
  box-shadow: var(--shadow);
  transform: scale(1.03);
}

.dismiss-btn {
  position: absolute;
  top: 0.35rem;
  right: 0.35rem;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--neutral-400);
  font-size: 0.75rem;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, transform 0.15s;
}

.dismiss-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.dismiss-btn:active {
  transform: scale(0.92);
}

.desktop-notification.collecting .dismiss-btn {
  display: none;
}

.icon {
  font-size: 1.35rem;
  flex-shrink: 0;
}

.content {
  min-width: 0;
}

.title {
  font-family: var(--label-label-3-fontfamily);
  font-size: var(--label-label-3-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--label-label-3-lineheight);
  letter-spacing: var(--label-label-3-letterspacing);
  margin-bottom: 0.2rem;
}

.body {
  font-family: var(--body-body-4-fontfamily);
  font-size: var(--body-body-4-fontsize);
  font-weight: var(--weights-medium);
  line-height: var(--body-body-4-lineheight);
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@keyframes pop-in {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.4);
  }
  100% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes collect-shrink {
  0% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
    filter: blur(0);
  }
  60% {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(0.35);
    filter: blur(1px);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.05);
    filter: blur(4px);
  }
}
</style>
