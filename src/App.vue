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
