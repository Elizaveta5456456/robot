<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { getCarImageCandidates } from '../utils/carAssets.js'

const ALERT_PADDING = 16

const props = defineProps({
  visible: { type: Boolean, default: false },
  scale: { type: Number, default: 1 },
  color: { type: String, default: '#22c55e' },
  status: { type: String, default: 'green' },
  hasAlert: { type: Boolean, default: false },
  pendingCount: { type: Number, default: 0 },
  carriedCount: { type: Number, default: 0 },
  carModel: { type: String, default: '1' },
  carPositionStyle: { type: Object, default: () => ({}) },
  isMoving: { type: Boolean, default: false },
  isOnMission: { type: Boolean, default: false },
  isDragging: { type: Boolean, default: false },
  isSlingshot: { type: Boolean, default: false },
  onDragStart: { type: Function, default: null },
  onDragMove: { type: Function, default: null },
  onDragEnd: { type: Function, default: null },
})

const emit = defineEmits(['click'])

const imgRef = ref(null)
const imgSize = ref({ w: 150, h: 90 })

const candidateIndex = ref(0)

const imageCandidates = computed(() =>
  getCarImageCandidates(props.status, props.carModel)
)

const currentImageSrc = computed(
  () => imageCandidates.value[candidateIndex.value] ?? imageCandidates.value.at(-1)
)

watch(
  () => props.carModel,
  () => {
    candidateIndex.value = 0
  }
)

watch(
  () => props.status,
  () => {
    candidateIndex.value = 0
  }
)

function onImageError() {
  if (candidateIndex.value < imageCandidates.value.length - 1) {
    candidateIndex.value += 1
  }
}

function updateImageSize() {
  const el = imgRef.value
  if (!el) return
  imgSize.value = {
    w: el.offsetWidth || 150,
    h: el.offsetHeight || 90,
  }
}

function onImageLoad() {
  updateImageSize()
  if (!resizeObserver && imgRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateImageSize)
    resizeObserver.observe(imgRef.value)
  }
}

let resizeObserver = null

onMounted(() => {
  window.addEventListener('resize', updateImageSize)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', updateImageSize)
})

watch(
  () => props.scale,
  () => {
    requestAnimationFrame(updateImageSize)
  }
)

const wrapperStyle = computed(() => ({
  ...props.carPositionStyle,
  '--car-scale': props.scale,
  '--car-glow': `${props.color}55`,
  '--alert-w': `${imgSize.value.w + ALERT_PADDING}px`,
  '--alert-h': `${imgSize.value.h + ALERT_PADDING}px`,
}))

const statusLabel = computed(() => {
  switch (props.status) {
    case 'green':
      return 'Все задачи выполнены'
    case 'yellow':
      return 'Есть незавершённые задачи'
    case 'red':
      return 'Много невыполненных задач'
    default:
      return ''
  }
})

let suppressClick = false

function onPointerDown(e) {
  if (e.button !== 0) return
  suppressClick = false
  props.onDragStart?.(e.clientX, e.clientY)
  e.currentTarget.setPointerCapture(e.pointerId)
}

function onPointerMove(e) {
  props.onDragMove?.(e.clientX, e.clientY)
}

function onPointerUp(e) {
  suppressClick = props.onDragEnd?.(e.clientX, e.clientY) ?? false
  e.currentTarget.releasePointerCapture(e.pointerId)
}

function onClick() {
  if (suppressClick) {
    suppressClick = false
    return
  }
  emit('click')
}
</script>

<template>
  <Transition name="car-enter">
    <div
      v-if="visible"
      class="car-wrapper"
      :class="[
        `status-${status}`,
        {
          'has-alert': hasAlert,
          'is-moving': isMoving,
          'is-idle': !isMoving && !isOnMission && !isDragging && !isSlingshot,
          'is-mission': isOnMission,
          'is-dragging': isDragging,
          'is-slingshot': isSlingshot,
        },
      ]"
      :style="wrapperStyle"
    >
      <button
        class="car-unit"
        :aria-label="`Машинка-индикатор: ${carriedCount} задач. ${statusLabel}`"
        @click="onClick"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <img
          ref="imgRef"
          :key="carModel"
          :src="currentImageSrc"
          :alt="`Модель ${carModel}, статус ${status}`"
          class="car-image"
          draggable="false"
          @load="onImageLoad"
          @error="onImageError"
        />
        <span v-if="carriedCount > 0" class="car-badge">{{ carriedCount }}</span>
        <div v-if="hasAlert" class="alert-pulse" aria-hidden="true" />
      </button>
      <p class="car-hint">{{ statusLabel }}</p>
    </div>
  </Transition>
</template>

<style scoped>
.car-wrapper {
  position: fixed;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  transform: translate(-50%, -50%) rotate(var(--car-angle, 0deg))
    scale(var(--car-scale, 1));
  transform-origin: center center;
  will-change: left, top, transform;
  pointer-events: none;
}

.car-unit {
  position: relative;
  display: block;
  padding: 0;
  margin: 0;
  border: none;
  background: none;
  cursor: grab;
  pointer-events: auto;
  line-height: 0;
  touch-action: none;
}

.is-dragging .car-unit {
  cursor: grabbing;
}

.is-slingshot .car-unit {
  cursor: default;
}

.is-idle .car-unit {
  animation: idle-float 3s ease-in-out infinite;
}

.is-moving .car-unit,
.is-mission .car-unit,
.is-slingshot .car-unit {
  animation: drive-bounce 0.25s ease-in-out infinite;
}

.car-unit:active {
  transform: scale(0.96);
}

.car-image {
  display: block;
  width: 150px;
  height: auto;
  max-height: 90px;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
  transition: filter 0.4s ease;
}

.car-unit:hover .car-image {
  filter: drop-shadow(0 0 12px var(--car-glow));
}

.has-alert .car-image {
  animation: wiggle 0.5s ease-in-out 3;
  filter: drop-shadow(0 0 18px var(--car-glow));
}

.car-badge {
  position: absolute;
  top: -2px;
  right: 0;
  min-width: 26px;
  height: 26px;
  padding: 0 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0f172a;
  color: #fff;
  font-weight: 800;
  font-size: 0.8rem;
  border-radius: 13px;
  border: 2px solid currentColor;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  z-index: 2;
  line-height: 1;
}

.status-green .car-badge {
  border-color: var(--green);
  color: var(--green);
}

.status-yellow .car-badge {
  border-color: var(--yellow);
  color: var(--yellow);
}

.status-red .car-badge {
  border-color: var(--red);
  color: var(--red);
  animation: badge-bounce 0.5s ease infinite alternate;
}

.alert-pulse {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--alert-w, 166px);
  height: var(--alert-h, 106px);
  transform: translate(-50%, -50%);
  border: 2px solid;
  border-radius: 6px;
  box-sizing: border-box;
  animation: pulse-expand 1s ease-out infinite;
  pointer-events: none;
}

.status-green .alert-pulse {
  border-color: var(--green);
}

.status-yellow .alert-pulse {
  border-color: var(--yellow);
}

.status-red .alert-pulse {
  border-color: var(--red);
}

.car-hint {
  font-size: 0.75rem;
  color: var(--text-muted);
  text-align: center;
  max-width: 160px;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.3s ease, transform 0.3s ease;
  pointer-events: none;
  white-space: nowrap;
  line-height: 1.3;
}

.car-wrapper:hover .car-hint {
  opacity: 1;
  transform: translateY(0);
}

.car-enter-enter-active {
  animation: drive-in 0.9s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.car-enter-leave-active {
  animation: drive-out 0.5s ease-in forwards;
}

@keyframes idle-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

@keyframes drive-bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-3px);
  }
}

@keyframes wiggle {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-6deg);
  }
  75% {
    transform: rotate(6deg);
  }
}

@keyframes pulse-expand {
  0% {
    opacity: 0.75;
    transform: translate(-50%, -50%) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.04);
  }
}

@keyframes badge-bounce {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.12);
  }
}

@keyframes drive-in {
  0% {
    opacity: 0;
    filter: blur(4px);
  }
  100% {
    opacity: 1;
    filter: blur(0);
  }
}

@keyframes drive-out {
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.2) rotate(720deg);
  }
}

@media (max-width: 768px) {
  .car-image {
    width: 120px;
    max-height: 72px;
  }

  .car-hint {
    opacity: 1;
    transform: none;
  }
}
</style>
