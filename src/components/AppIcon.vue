<script setup>
defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '' },
  size: { type: Number, default: 24 },
})
</script>

<template>
  <span
    class="app-icon"
    role="img"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : 'true'"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      '--icon-url': `url(${src})`,
    }"
  />
</template>

<style scoped>
.app-icon {
  display: inline-block;
  flex-shrink: 0;
  background-color: var(--icon-color);
  opacity: 1;
  vertical-align: middle;
  -webkit-mask: var(--icon-url) no-repeat center / contain;
  mask: var(--icon-url) no-repeat center / contain;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

:global(.tool-btn:hover) .app-icon,
:global(.panel-title:hover) .app-icon {
  opacity: 0.6;
  transform: scale(1.15);
  animation: icon-shake 0.45s ease-in-out;
}

@keyframes icon-shake {
  0%,
  100% {
    transform: scale(1.15) rotate(0deg);
  }
  20% {
    transform: scale(1.15) rotate(-8deg);
  }
  40% {
    transform: scale(1.15) rotate(8deg);
  }
  60% {
    transform: scale(1.15) rotate(-5deg);
  }
  80% {
    transform: scale(1.15) rotate(5deg);
  }
}
</style>
