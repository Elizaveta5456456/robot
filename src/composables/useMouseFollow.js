import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const ARRIVAL_THRESHOLD = 28
const MAX_SPEED = 5
const MIN_SPEED = 1.2
const ROTATION_LERP = 0.12
const CAR_ANGLE_OFFSET = 90

const BOUNDS_TOP = 72
const BOUNDS_SIDE = 40
const BOUNDS_BOTTOM = 48

function lerpAngle(current, target, factor) {
  let diff = target - current
  while (diff > 180) diff -= 360
  while (diff < -180) diff += 360
  return current + diff * factor
}

function clampPosition(x, y) {
  const maxX = window.innerWidth - BOUNDS_SIDE
  const maxY = window.innerHeight - BOUNDS_BOTTOM
  return {
    x: Math.max(BOUNDS_SIDE, Math.min(maxX, x)),
    y: Math.max(BOUNDS_TOP, Math.min(maxY, y)),
  }
}

export function useMouseFollow(enabled) {
  const posX = ref(0)
  const posY = ref(0)
  const angle = ref(0)
  const isMoving = ref(false)
  const isInitialized = ref(false)

  let mouseX = 0
  let mouseY = 0
  let rafId = null

  function initPosition() {
    const start = clampPosition(window.innerWidth * 0.82, window.innerHeight * 0.78)
    posX.value = start.x
    posY.value = start.y
    mouseX = posX.value
    mouseY = posY.value
    isInitialized.value = true
  }

  function onMouseMove(e) {
    mouseX = e.clientX
    mouseY = e.clientY
  }

  function tick() {
    if (!isInitialized.value) {
      rafId = requestAnimationFrame(tick)
      return
    }

    const dx = mouseX - posX.value
    const dy = mouseY - posY.value
    const dist = Math.hypot(dx, dy)
    const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + CAR_ANGLE_OFFSET

    angle.value = lerpAngle(angle.value, targetAngle, ROTATION_LERP)

    if (dist > ARRIVAL_THRESHOLD) {
      const speedFactor = Math.min(1, dist / 200)
      const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * speedFactor
      const moveX = (dx / dist) * speed
      const moveY = (dy / dist) * speed

      const next = clampPosition(posX.value + moveX, posY.value + moveY)
      posX.value = next.x
      posY.value = next.y
      isMoving.value = true
    } else {
      isMoving.value = false
    }

    rafId = requestAnimationFrame(tick)
  }

  const carPositionStyle = computed(() => ({
    left: `${posX.value}px`,
    top: `${posY.value}px`,
    '--car-angle': `${angle.value}deg`,
  }))

  function start() {
    initPosition()
    window.addEventListener('mousemove', onMouseMove)
    rafId = requestAnimationFrame(tick)
  }

  function stop() {
    window.removeEventListener('mousemove', onMouseMove)
    if (rafId) cancelAnimationFrame(rafId)
  }

  watch(
    enabled,
    (val) => {
      if (val) start()
      else stop()
    },
    { immediate: true }
  )

  onMounted(() => {
    if (enabled.value) start()
  })

  onUnmounted(stop)

  return {
    carPositionStyle,
    isMoving,
    angle,
  }
}
