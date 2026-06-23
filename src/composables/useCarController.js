import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

const ARRIVAL_THRESHOLD = 28
const MAX_SPEED = 5
const MIN_SPEED = 1.2
const ROTATION_LERP = 0.12
const CAR_ANGLE_OFFSET = 90
const SLINGSHOT_SPEED = 22
const SLINGSHOT_MIN_PULL = 36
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
  return {
    x: Math.max(BOUNDS_SIDE, Math.min(window.innerWidth - BOUNDS_SIDE, x)),
    y: Math.max(BOUNDS_TOP, Math.min(window.innerHeight - BOUNDS_BOTTOM, y)),
  }
}

export function randomPickupPosition(existing = []) {
  const top = BOUNDS_TOP + 40
  const bottom = window.innerHeight - BOUNDS_BOTTOM - 40
  const left = BOUNDS_SIDE + 40
  const right = Math.min(window.innerWidth * 0.62, window.innerWidth - BOUNDS_SIDE - 40)

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const pos = clampPosition(
      left + Math.random() * Math.max(80, right - left),
      top + Math.random() * Math.max(80, bottom - top)
    )
    const tooClose = existing.some(
      (b) => Math.hypot(b.x - pos.x, b.y - pos.y) < 100
    )
    if (!tooClose) return pos
  }

  return clampPosition(left + Math.random() * 200, top + Math.random() * 200)
}

export function useCarController(enabled, missionTarget, hasPendingPickups) {
  const posX = ref(0)
  const posY = ref(0)
  const angle = ref(0)
  const isMoving = ref(false)
  const isInitialized = ref(false)
  const isOnMission = ref(false)
  const isDragging = ref(false)
  const isSlingshot = ref(false)

  let mouseX = 0
  let mouseY = 0
  let rafId = null
  let arrivalCallback = null
  let mode = 'cursor'
  let slingshotVx = 0
  let slingshotVy = 0
  let dragStart = null

  function initPosition() {
    const start = clampPosition(window.innerWidth * 0.82, window.innerHeight * 0.78)
    posX.value = start.x
    posY.value = start.y
    mouseX = posX.value
    mouseY = posY.value
    isInitialized.value = true
  }

  function onMouseMove(e) {
    if (mode !== 'dragging') {
      mouseX = e.clientX
      mouseY = e.clientY
    }
  }

  function getPosition() {
    return { x: posX.value, y: posY.value }
  }

  function isBusy() {
    return mode === 'dragging' || mode === 'slingshot'
  }

  function getDestination() {
    if (mode === 'slingshot' || mode === 'dragging') return null
    if (missionTarget?.value) {
      return { x: missionTarget.value.x, y: missionTarget.value.y }
    }
    if (hasPendingPickups?.value) {
      return { x: posX.value, y: posY.value }
    }
    return { x: mouseX, y: mouseY }
  }

  function tickSlingshot() {
    posX.value += slingshotVx
    posY.value += slingshotVy
    isMoving.value = true

    const angleRad = Math.atan2(slingshotVy, slingshotVx)
    angle.value = lerpAngle(angle.value, (angleRad * 180) / Math.PI + CAR_ANGLE_OFFSET, 0.2)

    const hitLeft = posX.value <= BOUNDS_SIDE
    const hitRight = posX.value >= window.innerWidth - BOUNDS_SIDE
    const hitTop = posY.value <= BOUNDS_TOP
    const hitBottom = posY.value >= window.innerHeight - BOUNDS_BOTTOM

    if (hitLeft || hitRight || hitTop || hitBottom) {
      posX.value = Math.max(BOUNDS_SIDE, Math.min(window.innerWidth - BOUNDS_SIDE, posX.value))
      posY.value = Math.max(BOUNDS_TOP, Math.min(window.innerHeight - BOUNDS_BOTTOM, posY.value))
      mode = 'cursor'
      isSlingshot.value = false
      isMoving.value = false
      slingshotVx = 0
      slingshotVy = 0
    }
  }

  function tick() {
    if (!isInitialized.value) {
      rafId = requestAnimationFrame(tick)
      return
    }

    if (mode === 'slingshot') {
      tickSlingshot()
      rafId = requestAnimationFrame(tick)
      return
    }

    if (mode === 'dragging') {
      isMoving.value = false
      isOnMission.value = false
      rafId = requestAnimationFrame(tick)
      return
    }

    const dest = getDestination()
    if (!dest) {
      rafId = requestAnimationFrame(tick)
      return
    }

    const dx = dest.x - posX.value
    const dy = dest.y - posY.value
    const dist = Math.hypot(dx, dy)
    const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + CAR_ANGLE_OFFSET

    angle.value = lerpAngle(angle.value, targetAngle, ROTATION_LERP)
    isOnMission.value = Boolean(missionTarget?.value)

    if (dist > ARRIVAL_THRESHOLD) {
      const speedFactor = Math.min(1, dist / 200)
      const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * speedFactor
      const next = clampPosition(
        posX.value + (dx / dist) * speed,
        posY.value + (dy / dist) * speed
      )
      posX.value = next.x
      posY.value = next.y
      isMoving.value = true
    } else {
      isMoving.value = false
      if (missionTarget?.value && arrivalCallback) {
        const cb = arrivalCallback
        arrivalCallback = null
        cb()
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  function waitForArrival() {
    return new Promise((resolve) => {
      if (!missionTarget?.value) {
        resolve()
        return
      }
      const dest = missionTarget.value
      const dist = Math.hypot(dest.x - posX.value, dest.y - posY.value)
      if (dist <= ARRIVAL_THRESHOLD) {
        resolve()
        return
      }
      arrivalCallback = resolve
    })
  }

  function startCarDrag(clientX, clientY) {
    if (mode === 'slingshot') return
    dragStart = {
      pointerX: clientX,
      pointerY: clientY,
      carX: posX.value,
      carY: posY.value,
      angle: angle.value,
    }
    mode = 'dragging'
    isDragging.value = true
    missionTarget.value = null
  }

  function moveCarDrag(clientX, clientY) {
    if (mode !== 'dragging' || !dragStart) return
    const dx = clientX - dragStart.pointerX
    const dy = clientY - dragStart.pointerY
    const next = clampPosition(dragStart.carX + dx, dragStart.carY + dy)
    posX.value = next.x
    posY.value = next.y
    angle.value = dragStart.angle
  }

  function endCarDrag(clientX, clientY) {
    if (mode !== 'dragging' || !dragStart) {
      isDragging.value = false
      return false
    }

    const dx = clientX - dragStart.pointerX
    const dy = clientY - dragStart.pointerY
    const pullDist = Math.hypot(dx, dy)
    const didSlingshot =
      pullDist >= SLINGSHOT_MIN_PULL &&
      launchSlingshot(dragStart.carX, dragStart.carY, posX.value, posY.value)

    dragStart = null
    isDragging.value = false

    if (!didSlingshot) {
      mode = 'cursor'
    }

    return didSlingshot || pullDist > 8
  }

  function launchSlingshot(anchorX, anchorY, pullX, pullY) {
    const dx = anchorX - pullX
    const dy = anchorY - pullY
    const len = Math.hypot(dx, dy)
    if (len < SLINGSHOT_MIN_PULL) return false

    slingshotVx = (dx / len) * SLINGSHOT_SPEED
    slingshotVy = (dy / len) * SLINGSHOT_SPEED
    mode = 'slingshot'
    isSlingshot.value = true
    isOnMission.value = false
    return true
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
    arrivalCallback = null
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
    isOnMission,
    isDragging,
    isSlingshot,
    waitForArrival,
    getPosition,
    isBusy,
    startCarDrag,
    moveCarDrag,
    endCarDrag,
  }
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
