<template>
  <div
    :class="[
      'relative overflow-hidden rounded',
      baseClass,
      animated ? 'skeleton-shimmer' : '',
    ]"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <slot />
  </div>
</template>

<script setup>
const props = defineProps({
  baseClass: { type: String, default: "bg-white/10 h-4" },
  animated: { type: Boolean, default: true },
});
</script>

<style scoped>
@keyframes shimmer {
  100% {
    transform: translateX(100%);
  }
}
.skeleton-shimmer::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.35) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: shimmer 1.2s infinite;
}
</style>
