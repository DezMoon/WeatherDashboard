<template>
  <div id="app" class="min-h-screen">
    <header class="container mx-auto px-4 py-6">
      <div class="flex justify-between items-center glass p-4 gap-4 flex-wrap">
        <h1 class="text-2xl font-bold text-white flex items-center">
          🌍 {{ $t("title") }}
        </h1>

        <!-- Controls -->
        <div class="flex flex-wrap gap-2 items-center">
          <!-- Language Toggle -->
          <button
            @click="toggleLanguage('en')"
            :class="[
              'px-3 py-1 rounded text-sm font-medium transition-colors',
              $i18n.locale === 'en'
                ? 'bg-white text-blue-600'
                : 'text-white hover:bg-white/20',
            ]"
          >
            EN
          </button>
          <button
            @click="toggleLanguage('de')"
            :class="[
              'px-3 py-1 rounded text-sm font-medium transition-colors',
              $i18n.locale === 'de'
                ? 'bg-white text-blue-600'
                : 'text-white hover:bg-white/20',
            ]"
          >
            DE
          </button>

          <!-- Unit Toggle -->
          <button
            @click="toggleUnits"
            class="px-3 py-1 rounded text-sm font-medium transition-colors text-white hover:bg-white/20 border border-white/20"
            :title="
              unitSystem === 'metric'
                ? 'Switch to Fahrenheit'
                : 'Wechsel zu Celsius'
            "
          >
            {{ unitSystem === "metric" ? "°C" : "°F" }}
          </button>

          <!-- Theme Toggle (Cycle: system -> dark -> light) -->
          <button
            @click="cycleTheme"
            class="px-3 py-1 rounded text-sm font-medium transition-colors text-white hover:bg-white/20 border border-white/20"
            :title="themeTooltip"
          >
            <span v-if="themeMode === 'system'">🖥️</span>
            <span v-else-if="themeMode === 'dark'">🌙</span>
            <span v-else>☀️</span>
          </button>
          <!-- Runtime API Key Config -->
          <button
            @click="showKeyModal = true"
            class="px-3 py-1 rounded text-sm font-medium transition-colors text-white hover:bg-white/20 border border-white/20"
            title="Set API Key"
          >
            🔑
          </button>
        </div>
      </div>
    </header>

    <main class="container mx-auto px-4 pb-8">
      <router-view />
    </main>

    <!-- Footer -->
    <footer class="container mx-auto px-4 py-4">
      <div class="text-center text-white/70 text-sm">
        <p>
          {{ $t("title") }} - Vue.js Project developed by
          <a href="https://github.com/DezMoon/WeatherDashboard" target="_blank"
            >MoongaDez</a
          >
        </p>
      </div>
    </footer>

    <!-- API Key Modal -->
    <div
      v-if="showKeyModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        class="bg-slate-800 text-white rounded-lg shadow-xl w-full max-w-md p-6 space-y-4 relative"
      >
        <h2 class="text-lg font-semibold flex items-center gap-2">
          🔑 <span>OpenWeather API Key</span>
        </h2>
        <p class="text-sm text-white/70 leading-relaxed">
          Enter your OpenWeather key. Stored locally (localStorage) and used
          immediately without redeploy. This overrides build-time env unless
          cleared.
        </p>
        <input
          v-model="apiKeyInput"
          type="text"
          placeholder="VITE_OPENWEATHER_API_KEY"
          class="w-full px-3 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm tracking-wider"
        />
        <div class="flex items-center justify-between text-xs text-white/50">
          <span v-if="savedKeyTruncated">Saved: {{ savedKeyTruncated }}</span>
          <button v-if="savedKey" class="hover:text-red-300" @click="clearKey">
            Remove
          </button>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button
            class="px-3 py-1 text-sm rounded bg-white/10 hover:bg-white/20"
            @click="closeModal"
          >
            Cancel
          </button>
          <button
            class="px-3 py-1 text-sm rounded bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="!apiKeyInput.trim()"
            @click="saveKey"
          >
            Save
          </button>
        </div>
        <button
          class="absolute top-2 right-2 text-white/50 hover:text-white"
          @click="closeModal"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from "vue-i18n";
import { ref, watchEffect, computed } from "vue";

// Global reactive unit system (basic approach; could use provide/inject or a store later)
const unitSystem = ref(localStorage.getItem("weather:units") || "metric");
// Theme mode: 'system' | 'dark' | 'light'
const storedTheme = localStorage.getItem("weather:theme-mode");
const themeMode = ref(
  storedTheme === "dark" || storedTheme === "light" || storedTheme === "system"
    ? storedTheme
    : "system"
);
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
const isDark = ref(false); // derived

const { locale } = useI18n();

// Runtime API key modal state
const showKeyModal = ref(false);
const apiKeyInput = ref("");
const savedKey = localStorage.getItem("weather:apiKey") || "";
if (savedKey) apiKeyInput.value = savedKey;

const savedKeyTruncated = computed(() => {
  if (!savedKey) return "";
  if (savedKey.length <= 8) return savedKey;
  return savedKey.slice(0, 4) + "…" + savedKey.slice(-2);
});

const saveKey = () => {
  const v = apiKeyInput.value.trim();
  if (!v) return;
  localStorage.setItem("weather:apiKey", v);
  // Soft feedback via event (optional consumers can refetch)
  window.dispatchEvent(new CustomEvent("weather:apiKey-updated"));
  closeModal();
  // Immediate reload ensures any early service calls re-evaluate
  location.reload();
};
const clearKey = () => {
  localStorage.removeItem("weather:apiKey");
  apiKeyInput.value = "";
  window.dispatchEvent(new CustomEvent("weather:apiKey-updated"));
  closeModal();
  location.reload();
};
const closeModal = () => (showKeyModal.value = false);

const toggleLanguage = (lang) => {
  locale.value = lang;
  localStorage.setItem("weather-app-locale", lang);
};

const toggleUnits = () => {
  unitSystem.value = unitSystem.value === "metric" ? "imperial" : "metric";
  localStorage.setItem("weather:units", unitSystem.value);
  // Emit custom event so views can refetch with new units (simple bus pattern)
  window.dispatchEvent(
    new CustomEvent("weather:units-updated", { detail: unitSystem.value })
  );
};

const deriveDark = () => {
  if (themeMode.value === "system") {
    return prefersDark.matches;
  }
  return themeMode.value === "dark";
};

const applyThemeClass = () => {
  isDark.value = deriveDark();
  document.documentElement.classList.toggle("dark", isDark.value);
};

const cycleTheme = () => {
  themeMode.value =
    themeMode.value === "system"
      ? "dark"
      : themeMode.value === "dark"
      ? "light"
      : "system";
  localStorage.setItem("weather:theme-mode", themeMode.value);
  applyThemeClass();
};

prefersDark.addEventListener("change", () => {
  if (themeMode.value === "system") applyThemeClass();
});

const themeTooltip = computed(() => {
  if (themeMode.value === "system") return "Theme: System (click for Dark)";
  if (themeMode.value === "dark") return "Theme: Dark (click for Light)";
  return "Theme: Light (click for System)";
});

watchEffect(() => applyThemeClass());

// Load saved language preference
const savedLocale = localStorage.getItem("weather-app-locale");
if (savedLocale) {
  locale.value = savedLocale;
}
</script>

<style scoped>
/* Component specific styles can go here if needed */
</style>
