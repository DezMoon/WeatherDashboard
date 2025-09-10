<template>
  <div class="glass p-6">
    <div class="flex flex-col sm:flex-row gap-4 items-center">
      <!-- Search Input -->
      <div class="flex-1 relative">
        <input
          v-model="searchQuery"
          @keyup.enter="handleSearch"
          :placeholder="$t('search.placeholder')"
          class="w-full px-4 py-3 rounded-lg border border-white/20 bg-white/10 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent backdrop-blur-sm"
          :disabled="isLoading"
        />
        <div
          v-if="isLoading"
          class="absolute right-3 top-1/2 transform -translate-y-1/2"
        >
          <div class="loading-spinner"></div>
        </div>
      </div>

      <!-- Search Buttons -->
      <div class="flex gap-2">
        <button
          @click="handleSearch"
          :disabled="isLoading || !searchQuery.trim()"
          class="px-6 py-3 bg-white text-blue-600 rounded-lg font-medium hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          {{ isLoading ? $t("search.loading") : $t("search.button") }}
        </button>

        <button
          @click="handleCurrentLocation"
          :disabled="isLoading"
          class="px-4 py-3 bg-white/20 text-white rounded-lg font-medium hover:bg-white/30 focus:outline-none focus:ring-2 focus:ring-white/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 backdrop-blur-sm"
          title="Use current location"
        >
          📍
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  isLoading: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["search", "current-location"]);

const searchQuery = ref("");
const autoSearchEnabled = ref(true); // future setting toggle

// Debounce user typing to auto-trigger search (improves UX & reduces API calls)
let debounceTimer;
watch(
  () => searchQuery.value,
  (val) => {
    if (!autoSearchEnabled.value) return;
    clearTimeout(debounceTimer);
    if (!val.trim()) return;
    debounceTimer = setTimeout(() => {
      handleSearch();
    }, 600);
  }
);

const handleSearch = () => {
  if (!searchQuery.value.trim() || props.isLoading) return;
  emit("search", searchQuery.value.trim());
};

const handleCurrentLocation = () => {
  if (props.isLoading) return;
  emit("current-location");
};
</script>
