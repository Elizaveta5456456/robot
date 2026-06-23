<template>
  <div class="desktop">
    <header class="top-bar">
      <h1 class="brand heading-h5-medium">Интеркар</h1>
    </header>

    <slot />
  </div>
</template>

<style scoped>
.desktop {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: url('/BG.png') center / cover no-repeat;
}

.top-bar {
  position: relative;
  z-index: 200;
  padding: 1.25rem 2rem;
}

.brand {
  color: var(--neutral-50);
}

@media (max-width: 768px) {
  .top-bar {
    padding: 1rem;
  }
}
</style>
